import type { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";
import { solveXpbdSupportLevels } from "./solveXpbdSupportLevels";
import { AutoMovieEngineXpbdSupportRows } from "../AutoMovieEngineXpbdSupportRows";
import type { AutoMovieEngineXpbdArticulation } from "../AutoMovieEngineXpbdArticulation";

function solveXpbdSupportCascadeImplementation(
  input: AutoMovieEngineXpbdSupportRows.IInput,
): number[] | null {
  return cascade(input, false) ?? cascade(input, true);
}

/*
 * The cascade with the holds strict, or relaxed behind a level of their own.
 */
function cascade(
  input: AutoMovieEngineXpbdSupportRows.IInput,
  relaxed: boolean,
): number[] | null {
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
  const holds: number[] = [...AutoMovieEngineXpbdSupportRows.independent(set)].sort(
    (a: number, b: number): number => a - b,
  );

  // The variables: the unknowns, the wrench residual, the motion residual
  // and, relaxed, the holds' residual.
  const width: number = target.length;
  const wrench: number = size;
  const moved: number = wrench + width;
  const held: number = moved + motion.length;
  const count: number = held + (relaxed ? holds.length : 0);
  const equalities: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow[] = [];
  const inequalities: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow[] = [];
  const keys: string[] = [];
  function inequality(
    key: string,
    indices: number[],
    weights: number[],
    value: number,
  ): void {
    keys.push(key);
    inequalities.push({ indices, weights, value });
  }
  holds.forEach((r: number, h: number): void => {
    equalities.push({
      indices: [
        ...k[r]!.map((_: number, s: number): number => s),
        ...(relaxed ? [held + h] : []),
      ],
      weights: [...k[r]!, ...(relaxed ? [-1] : [])],
      value: -u[r]! - set.rows[r]!.velocity,
    });
  });
  // A patch is named by its body's state and its order among that body's
  // patches, so the warm start finds its rows again on the next substep.
  const seen: Map<number, number> = new Map();
  for (const patch of set.patches) {
    const state: number = set.rows[patch.normals[0]!]!.state;
    const order: number = seen.get(state) ?? 0;
    seen.set(state, order + 1);
    const name: string = `${state}.${order}`;
    patch.normals.forEach((r: number, i: number): void =>
      inequality(`n${name}:${i}`, [r], [1], set.rows[r]!.lower!),
    );
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        inequality(
          `p${name}:${x}${z}`,
          [patch.tangents[0]!, patch.tangents[1]!, ...patch.normals],
          [-x, -z, ...patch.normals.map((): number => patch.friction)],
          -(
            patch.friction * patch.normal -
            x * patch.prior.first -
            z * patch.prior.second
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
        inequality(
          `t${name}:${s}`,
          [patch.torsion, ...patch.normals],
          [
            -s,
            ...levers.map((lever: number): number => patch.friction * lever),
          ],
          -given,
        );
    }
  }
  // Each direction of an actuated axis is bounded by its own cap.
  actuators.forEach(
    (actuator: AutoMovieEngineXpbdArticulation.IActuator, j: number): void => {
      inequality(
        `c${actuator.edge}:${actuator.axis}-`,
        [rows + j],
        [1],
        -actuator.reverse,
      );
      inequality(
        `c${actuator.edge}:${actuator.axis}+`,
        [rows + j],
        [-1],
        -actuator.cap,
      );
    },
  );
  // A bounded group's normal rows add at most its impulse.
  bounds.forEach(
    (bound: AutoMovieEngineXpbdSupportRows.IBound, b: number): void =>
      inequality(
        `b${b}`,
        [...bound.rows],
        bound.rows.map((): number => -1),
        -bound.impulse,
      ),
  );
  // The task's residual e = G x - g, one variable per wrench row.
  for (let m: number = 0; m < width; ++m)
    equalities.push({
      indices: [
        ...columns.map((_: number[], s: number): number => s),
        wrench + m,
      ],
      weights: [...columns.map((column: number[]): number => column[m]!), -1],
      value: target[m]!,
    });
  // The motion's residual m = W x - w, one variable per motion row.
  const rates: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow[] = motion.map(
    (
      row: AutoMovieEngineXpbdSupportRows.IMotion,
      i: number,
    ): AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow => ({
      indices: [
        ...row.weights.map((_: number, s: number): number => s),
        moved + i,
      ],
      weights: [...row.weights, -1],
      value: row.value,
    }),
  );
  function weigh(from: number, to: number): number[] {
    return new Array<number>(count)
      .fill(solveXpbdSupportLevels.REGULARIZATION)
      .map((value: number, i: number): number =>
        i >= from && i < to ? 1 : value,
      );
  }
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
  const zero: number[] = new Array<number>(count).fill(0);
  let fixed: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetRow[] = [];
  if (relaxed) {
    const hold: number[] | null = AutoMovieEngineXpbdSupportRows.level(
      weigh(held, count),
      zero,
      equalities,
      inequalities,
      keys,
      [],
    );
    if (hold === null) return null;
    fixed = fix(hold, held, count);
  }
  // Level one weighs each wrench row by its objective's weight, one without
  // (`IInput.weights`).
  const first: number[] | null = AutoMovieEngineXpbdSupportRows.level(
    weigh(wrench, moved).map((value: number, i: number): number =>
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
    weigh(moved, held),
    zero,
    [...equalities, ...fixed, ...fix(first, wrench, moved), ...rates],
    inequalities,
    keys,
    warm.second,
  );
  return (second ?? first).slice(0, size);
}
