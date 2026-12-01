import type { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";
import { solveXpbdSupportLevels } from "./solveXpbdSupportLevels";
import { AutoMovieEngineXpbdSupportRows } from "../AutoMovieEngineXpbdSupportRows";
import type { AutoMovieEngineXpbdArticulation } from "../AutoMovieEngineXpbdArticulation";

export function solveXpbdSupportCascadeImplementation(
  input: AutoMovieEngineXpbdSupportRows.IInput,
): number[] | null {
  const cascade: (relaxed: boolean) => number[] | null = prepareCascade(input);
  return cascade(false) ?? cascade(true);
}

/*
 * One inequality row with its warm start's key.
 */
interface IInequality {
  key: string;
  row: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow;
}

/*
 * Prepare one substep's cascade, read with the holds strict, or relaxed behind
 * a level of their own.
 */
function prepareCascade(
  input: AutoMovieEngineXpbdSupportRows.IInput,
): (relaxed: boolean) => number[] | null {
  const {
    k,
    u,
    columns,
    target,
    set,
    actuators,
    motion,
    warm,
  }: AutoMovieEngineXpbdSupportRows.IInput = input;
  const bounds: readonly AutoMovieEngineXpbdSupportRows.IBound[] =
    input.bounds ?? [];
  const rows: number = set.rows.length;
  const size: number = k[0]!.length;
  const unknowns: number[] = k[0]!.map((_: number, s: number): number => s);
  const holds: number[] = [...AutoMovieEngineXpbdSupportRows.independent(set)].sort(
    (a: number, b: number): number => a - b,
  );

  // The variables: the unknowns, the wrench residual, the motion residual
  // and, relaxed, the holds' residual.
  const width: number = target.length;
  const wrench: number = size;
  const moved: number = wrench + width;
  const held: number = moved + motion.length;
  const bounded: IInequality[] = [];
  // A patch is named by its body's state and its order among that body's
  // patches, so the warm start finds its rows again on the next substep.
  const states: number[] = set.patches.map(
    (patch: AutoMovieEngineXpbdArticulation.IPatch): number =>
      set.rows[patch.normals[0]!]!.state,
  );
  for (const [index, patch] of set.patches.entries()) {
    const state: number = states[index]!;
    const order: number = states
      .slice(0, index)
      .filter((other: number): boolean => other === state).length;
    const name: string = `${state}.${order}`;
    for (const [i, r] of patch.normals.entries())
      bounded.push(
        inequality(`n${name}:${i}`, [r], [1], set.rows[r]!.lower!),
      );
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        bounded.push(
          inequality(
            `p${name}:${x}${z}`,
            [patch.tangents[0]!, patch.tangents[1]!, ...patch.normals],
            [-x, -z, ...patch.normals.map((): number => patch.friction)],
            -(
              patch.friction * patch.normal -
              x * patch.prior.first -
              z * patch.prior.second
            ),
          ),
        );
    // The torsional row's moment is bounded by each pressed point's friction
    // pyramid on its lever from the centroid, |tau| <= mu sum_i (|r_i . t1| +
    // |r_i . t2|) N_i with N_i the point's whole normal impulse, the contact
    // passes' plus the row's: the most moment four corner points in their own
    // linearized cones give about the normal (TSID `contact-6d.cpp`,
    // `updateForceInequalityConstraints` and `updateForceGeneratorMatrix`).
    // It is an inequality on the impulse, not a hold: friction bounds the
    // force variables as TSID's cones do, and the patch's turning about its
    // normal stays the contact passes', as for the patch friction. A hold
    // would repeat across the patches of a tree whose joints cannot turn its
    // supports about the vertical against its root, a four-legged body's
    // two-axis legs or a Human's foot and toes, and its equalities would lose
    // full rank; the row carries the moment the task asks of the ground.
    if (patch.torsion !== undefined) {
      const pivot: AutoMovieEngineXpbdSupportRows.IRow =
        set.rows[patch.torsion]!;
      const first: AutoMovieEngineXpbdSupportRows.IRow =
        set.rows[patch.tangents[0]!]!;
      const second: AutoMovieEngineXpbdSupportRows.IRow =
        set.rows[patch.tangents[1]!]!;
      const levers: number[] = patch.normals.map((r: number): number => {
        const point: AutoMovieEngineXpbdSupportRows.IRow = set.rows[r]!;
        const dx: number = point.point.x - pivot.point.x;
        const dy: number = point.point.y - pivot.point.y;
        const dz: number = point.point.z - pivot.point.z;
        return (
          Math.abs(
            dx * first.direction.x +
              dy * first.direction.y +
              dz * first.direction.z,
          ) +
          Math.abs(
            dx * second.direction.x +
              dy * second.direction.y +
              dz * second.direction.z,
          )
        );
      });
      const given: number = patch.normals.reduce(
        (sum: number, r: number, i: number): number =>
          sum - patch.friction * levers[i]! * set.rows[r]!.lower!,
        0,
      );
      for (const s of [-1, 1])
        bounded.push(
          inequality(
            `t${name}:${s}`,
            [patch.torsion, ...patch.normals],
            [
              -s,
              ...levers.map((lever: number): number => patch.friction * lever),
            ],
            -given,
          ),
        );
    }
  }
  // Each direction of an actuated axis is bounded by its own cap.
  for (const [j, actuator] of actuators.entries())
    bounded.push(
      inequality(
        `c${actuator.edge}:${actuator.axis}-`,
        [rows + j],
        [1],
        -actuator.reverse,
      ),
      inequality(
        `c${actuator.edge}:${actuator.axis}+`,
        [rows + j],
        [-1],
        -actuator.cap,
      ),
    );
  // A bounded group's normal rows add at most its impulse.
  for (const [b, bound] of bounds.entries())
    bounded.push(
      inequality(
        `b${b}`,
        [...bound.rows],
        bound.rows.map((): number => -1),
        -bound.impulse,
      ),
    );
  const inequalities: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow[] =
    bounded.map(
      (entry: IInequality): AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow =>
        entry.row,
    );
  const keys: string[] = bounded.map((entry: IInequality): string => entry.key);
  // The task's residual e = G x - g, one variable per wrench row.
  const residuals: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow[] =
    target.map(
      (
        value: number,
        m: number,
      ): AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow => ({
        indices: [...unknowns, wrench + m],
        weights: [...columns.map((column: number[]): number => column[m]!), -1],
        value,
      }),
    );
  // The motion's residual m = W x - w, one variable per motion row.
  const rates: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow[] = motion.map(
    (
      row: AutoMovieEngineXpbdSupportRows.IMotion,
      i: number,
    ): AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow => ({
      indices: [...unknowns, moved + i],
      weights: [...row.weights, -1],
      value: row.value,
    }),
  );
  return (relaxed: boolean): number[] | null => {
    const count: number = held + (relaxed ? holds.length : 0);
    const equalities: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow[] = [
      ...holds.map(
        (
          r: number,
          h: number,
        ): AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow => ({
          indices: [...unknowns, ...(relaxed ? [held + h] : [])],
          weights: [...k[r]!, ...(relaxed ? [-1] : [])],
          value: -u[r]! - set.rows[r]!.velocity,
        }),
      ),
      ...residuals,
    ];
    const zero: number[] = new Array<number>(count).fill(0);
    const hold: number[] | null = relaxed
      ? AutoMovieEngineXpbdSupportRows.level(
          weigh(count, held, count),
          zero,
          equalities,
          inequalities,
          keys,
          [],
        )
      : [];
    if (hold === null) return null;
    const fixed: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow[] = relaxed
      ? fix(hold, held, count)
      : [];
    // Level one weighs each wrench row by its objective's weight, one without
    // (`IInput.weights`).
    const first: number[] | null = AutoMovieEngineXpbdSupportRows.level(
      weigh(count, wrench, moved).map((value: number, i: number): number =>
        i >= wrench && i < moved ? (input.weights?.[i - wrench] ?? 1) : value,
      ),
      zero,
      [...equalities, ...fixed],
      inequalities,
      keys,
      warm.first,
    );
    if (first === null) return null;
    const second: number[] | null = AutoMovieEngineXpbdSupportRows.level(
      weigh(count, moved, held),
      zero,
      [...equalities, ...fixed, ...fix(first, wrench, moved), ...rates],
      inequalities,
      keys,
      warm.second,
    );
    return (second ?? first).slice(0, size);
  };
}

/*
 * One inequality, `weights . x[indices] >= value`.
 */
function inequality(
  key: string,
  indices: number[],
  weights: number[],
  value: number,
): IInequality {
  return { key, row: { indices, weights, value } };
}

/*
 * The variables' objective weights: one from `from` up to `to`, the
 * regularization elsewhere.
 */
function weigh(count: number, from: number, to: number): number[] {
  return new Array<number>(count)
    .fill(solveXpbdSupportLevels.REGULARIZATION)
    .map((value: number, i: number): number =>
      i >= from && i < to ? 1 : value,
    );
}

/*
 * The rows that fix a solution's variables from `from` up to `to`.
 */
function fix(
  solution: number[],
  from: number,
  to: number,
): AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow[] {
  return solution.slice(from, to).map(
    (
      value: number,
      i: number,
    ): AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow => ({
      indices: [from + i],
      weights: [1],
      value,
    }),
  );
}
