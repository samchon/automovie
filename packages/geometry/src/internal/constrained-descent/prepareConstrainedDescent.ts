import { powBinary64 } from "../binary64/binary64Operations";
import { prepareBlockCholesky } from "../block-cholesky/prepareBlockCholesky";
import { ConstrainedRow } from "./ConstrainedRow";
import { FEASIBLE } from "./FEASIBLE";
import type { IConstrainedOutcome } from "./IConstrainedOutcome";
import type { IConstrainedPart } from "./IConstrainedPart";
import type { IConstrainedProblem } from "./IConstrainedProblem";
import type { IConstrainedStart } from "./IConstrainedStart";

/**
 * The change that is too small to go on for, a thousandth of half a variable's
 * range. A round ends after a step as short as this. It takes no step where the
 * gradient over what each variable costs is as small, which bounds the change
 * that is still to come.
 */
const STATIONARY: number = 1e-3;
/** The penalty of a group that no earlier descent held. */
const FIRST_PENALTY: number = 10;
/** The penalty past which a remaining violation is judged. */
const GREATEST_PENALTY: number = 1e6;
/** Share of the merit whose loss in one step ends a round. */
const SETTLED: number = Math.sqrt(Number.EPSILON);
/** Share of the merit below which a predicted loss is lost in rounding. */
const UNMEASURABLE: number = powBinary64(Number.EPSILON, 0.75);
/** Share of the foretold loss that a step must bring to be taken. */
const ACCEPTED: number = 1e-3;
/**
 * The longest change of a block in one step, half of a variable's range. Slopes
 * tell nothing of a joint that turns further, and such a step can end behind the
 * joint's bound, where the violation has a least of its own.
 */
const LONGEST: number = 1;
/**
 * Share by which a step may miss the length that it is to have.
 *
 * @reference SciPy v1.15.3, `scipy/optimize/_trustregion_exact.py`,
 *   `IterativeSubproblem`, `k_easy`.
 */
const SLACK: number = 0.1;
/** The corrections of one step, as `max_soc` of Ipopt. */
const CORRECTIONS: number = 4;

/** Where an inequality starts or stops pressing on the way of a model step. */
interface ITurn {
  readonly at: number;
  /** What it adds to the slope and to the curvature from there on. */
  readonly slope: number;
  readonly bend: number;
  readonly group: number;
  readonly row: number;
}

/** A block of a bundle's normal matrix and one block of the system that takes it. */
interface ICarry {
  /** First row and column in the bundle's normal matrix. */
  readonly row: number;
  readonly column: number;
  readonly height: number;
  readonly width: number;
  /** Where the block of the system starts. */
  readonly offset: number;
  readonly weight: number;
  /** Whether the system takes the block itself, its transpose, or both on its diagonal. */
  readonly way: "same" | "turned" | "both";
}

/** The groups that read the same parts, and what they add up to over those columns. */
interface IBundle {
  readonly members: readonly number[];
  readonly sums: readonly { readonly from: number; readonly size: number; readonly start: number; readonly weight: number }[];
  readonly carries: readonly ICarry[];
  readonly width: number;
  readonly local: Float64Array;
  /** The curvature of its rows under their forces, null where every row counts as straight. */
  readonly bend: Float64Array | null;
  /** What the model step has moved the columns by, and that times the curvature. */
  readonly moved: Float64Array;
  readonly turned: Float64Array;
  /** The way times the curvature. */
  readonly swung: Float64Array;
}

/**
 * Prepare a proximal augmented-Lagrangian descent over inequalities.
 *
 * The outer loop is the augmented Lagrangian of Conn, Gould, Sartenaer and
 * Toint, SIAM Journal on Optimization 6 (1996) 674-703, which gives disjoint
 * sets of constraints penalties of their own: a group that is feasible enough
 * after a round moves its multipliers, any other raises its own penalty. A
 * group that cannot hold therefore leaves the others as they are. An inequality
 * enters the merit only while its shifted value is positive (Nocedal and Wright,
 * Numerical Optimization, 2006, equation 17.65), so a met row costs nothing and
 * still counts when it is about to fail.
 *
 * The inner loop is the trust-region least squares of SciPy. A step is the least
 * of a model within a length. The length falls to a quarter of the step where
 * the merit loses less than a quarter of what the model foretold, and doubles
 * where it loses more than three quarters and the step was as long as it might
 * be. The damping that keeps the length is a multiple of the identity, since the
 * variables are scaled already. A multiple of the squared slopes would hold the
 * change back along the very ways that the rows leave free. A round ends where
 * the gradient, the step or the loss is too small to go on for.
 *
 * The model follows every row by its slope and keeps an inequality one-sided, so
 * a step sees a met row that it is about to break. A model that drops met rows
 * walks into them at every other step.
 *
 * To the squares of the slopes the model adds the curvature of the rows, each
 * under the force that the last model step found for it: the Hessian of the
 * Lagrangian of sequential quadratic programming (Nocedal and Wright, section
 * 18.1). Along the rows that hold nothing else opposes the cost of the change,
 * which is of the same size, so without it every step there falls short by a
 * share of the way and the descent only creeps. Before a first step no force is
 * known, and that step follows the slopes alone. Far from what the rows ask for
 * their forces are large, and the curvature can leave the model without a least.
 * It still bends the step the right way there, so the step is damped until it has
 * one, and the curvature stays.
 *
 * A long step along curved rows leaves them by its square, which the penalty
 * punishes more than the step gains (the Maratos effect). Such a step is
 * corrected before it is judged: the same model is solved again from the rows as
 * they are at the trial (Nocedal and Wright, section 18.3), as long as that
 * helps, and a few times at most (Wächter and Biegler, Mathematical Programming
 * 106, 2006, section 2.4). A corrected step is judged by the loss foretold for
 * the first one.
 *
 * The model is piecewise quadratic, and is solved by Newton steps with the exact
 * line search of ProxQP (`Simple-Robotics/proxsuite@4502e732b9`, BSD-2-Clause,
 * `include/proxsuite/proxqp/dense/linesearch.hpp:313-540`). It reads no
 * geometry. Each Newton step factors one symmetric matrix whose blocks follow
 * the rows, and changes only the rows that turned.
 *
 * @reference SciPy v1.15.3, BSD-3-Clause, `scipy/optimize/_lsq/trf.py`,
 *   `trf_no_bounds`, and `scipy/optimize/_lsq/common.py`, `update_tr_radius` and
 *   `check_termination`.
 * @param problem The problem, its groups' arrays reused on every call.
 */
export function prepareConstrainedDescent(problem: IConstrainedProblem) {
  const { sizes, groups } = problem;
  const starts: number[] = [];
  let count: number = 0;
  for (const size of sizes) {
    starts.push(count);
    count += size;
  }
  const alike = new Map<readonly IConstrainedPart[], number[]>();
  for (const [g, { parts }] of groups.entries()) {
    const members: number[] | undefined = alike.get(parts);
    if (members) members.push(g);
    else alike.set(parts, [g]);
  }
  const pairs: [number, number][] = [];
  for (const parts of alike.keys()) {
    const blocks: number[] = [...new Set(parts.flatMap(({ terms }) => terms.map(({ block }) => block)))];
    for (const [i, a] of blocks.entries())
      for (const b of blocks.slice(0, i)) pairs.push([a, b]);
  }
  const system = prepareBlockCholesky({ sizes, pairs });
  const diagonal: number[] = sizes.map((_, block) => system.offset(block, block));
  const bundles: readonly IBundle[] = [...alike].map(([parts, members]) => {
    const sums: { readonly from: number; readonly size: number; readonly start: number; readonly weight: number }[] = [];
    const placed: { readonly from: number; readonly size: number }[] = [];
    let width: number = 0;
    for (const { size, terms } of parts) {
      placed.push({ from: width, size });
      for (const { block, weight } of terms) sums.push({ from: width, size, start: starts[block]!, weight });
      width += size;
    }
    const carries: ICarry[] = [];
    for (const [p, { terms: part }] of parts.entries())
      for (const [q, { terms: other }] of parts.slice(0, p + 1).entries())
        for (const [i, a] of part.entries())
          for (const b of p === q ? other.slice(0, i + 1) : other) {
            const { from: row, size: height } = placed[p]!;
            const { from: column, size } = placed[q]!;
            const same: boolean = a.block >= b.block;
            carries.push({ row, column, height, width: size, weight: a.weight * b.weight,
              offset: same ? system.offset(a.block, b.block) : system.offset(b.block, a.block),
              way: p !== q && a.block === b.block ? "both" : same ? "same" : "turned" });
          }
    const columns = (): Float64Array => new Float64Array(width);
    return { members, sums, carries, width, local: columns(),
      bend: members.some((g) => groups[g]!.bend) ? new Float64Array(width * width) : null,
      moved: columns(), turned: columns(), swung: columns() };
  });
  const widest: number = bundles.reduce((most, { width }) => Math.max(most, width), 0);
  /** The normal matrix of the bundle at work. It is carried into the system and cleared before the next one. */
  const normal: Float64Array = new Float64Array(widest * widest);
  const used: Int32Array = new Int32Array(widest);
  /** The Newton steps that the descent has taken, and those that it may take. */
  let steps: number = 0;
  let budget: number = 0;
  const costs: Float64Array = new Float64Array(count).fill(1);
  if (problem.weights) for (const [block, weight] of problem.weights.entries())
    costs.fill(weight, starts[block]!, starts[block]! + sizes[block]!);
  const gradient: Float64Array = new Float64Array(count);
  const damping: Float64Array = new Float64Array(count);
  const step: Float64Array = new Float64Array(count);
  const way: Float64Array = new Float64Array(count);
  const trial: Float64Array = new Float64Array(count);
  const perRow = (): Float64Array[] => groups.map(({ values }) => new Float64Array(values.length));
  /** The rows as the problem reads them. */
  const read: readonly Float64Array[] = groups.map(({ values }) => values);
  /** The rows at the point, and where their slopes put them at the trial. */
  const here: readonly Float64Array[] = perRow();
  const there: readonly Float64Array[] = perRow();
  /** How fast each row changes along the way. */
  const rates: readonly Float64Array[] = perRow();
  /** What each row pushes with under the last model step. */
  const pushes: readonly Float64Array[] = perRow();
  const pressing: readonly Uint8Array[] = groups.map(({ kinds }) => new Uint8Array(kinds.length));
  let forces: readonly Float64Array[] = perRow();
  const penalties: Float64Array = new Float64Array(groups.length);
  /** Whether the system is factored as it stands, with its damping. */
  let factored: boolean = false;
  /** The length that a step may have, and the most that it may ever have. */
  const farthest: number = LONGEST * Math.sqrt(sizes.length);
  let region: number = farthest;
  /** The damping that keeps a step within the region, and what rounding takes on top to factor the system. */
  let damped: number = 0;
  let floor: number = 0;
  /** The damping that gave the last model without a least one. */
  let needed: number = 0;
  /** The model at the point, for a step that is taken back. */
  const kept = { values: new Float64Array(system.values.length), gradient: new Float64Array(count),
    pressing: groups.map(({ kinds }) => new Uint8Array(kinds.length)) };

  /** The shifted value of a row, before an inequality is cut off at zero. */
  function shifted(g: number, r: number, value: number): number {
    return groups[g]!.kinds[r] === ConstrainedRow.preferred ? value : value + forces[g]![r]! / penalties[g]!;
  }
  function weigh(g: number, r: number): number {
    return groups[g]!.kinds[r] === ConstrainedRow.preferred ? 1 : penalties[g]!;
  }
  function merit(point: Float64Array, rows: readonly Float64Array[]): number {
    let sum: number = 0;
    for (let i: number = 0; i < count; ++i) sum += costs[i]! * point[i]! * point[i]!;
    for (const [g, { kinds }] of groups.entries())
      for (let r: number = 0; r < kinds.length; ++r) {
        const value: number = shifted(g, r, rows[g]![r]!);
        if (value > 0 || kinds[r] !== ConstrainedRow.atMost) sum += weigh(g, r) * value * value;
      }
    return sum / 2;
  }
  /** The merit that the model gives to the trial. */
  function foretell(): number {
    let sum: number = 0;
    for (const { bend, moved, turned, width } of bundles)
      if (bend) for (let i: number = 0; i < width; ++i) sum += moved[i]! * turned[i]!;
    return merit(trial, there) + sum / 2;
  }
  /** Keep what every row pushes with at some values. */
  function weighForces(rows: readonly Float64Array[], known: (g: number) => boolean): void {
    for (const [g, { kinds }] of groups.entries())
      for (let r: number = 0; r < kinds.length; ++r) {
        const force: number = known(g) ? weigh(g, r) * shifted(g, r, rows[g]![r]!) : 0;
        pushes[g]![r] = kinds[r] === ConstrainedRow.atMost ? Math.max(0, force) : force;
      }
  }
  /** The largest violation of a group, as the problem reads it now. */
  function missed(g: number): number {
    const { kinds, values } = groups[g]!;
    let most: number = 0;
    for (let r: number = 0; r < values.length; ++r) {
      if (kinds[r] === ConstrainedRow.preferred) continue;
      const miss: number = kinds[r] === ConstrainedRow.atMost ? values[r]! : Math.abs(values[r]!);
      if (miss > most) most = miss;
    }
    return most;
  }
  function violation(): number {
    let most: number = 0;
    for (let g: number = 0; g < groups.length; ++g) most = Math.max(most, missed(g));
    return most;
  }
  /** Add a multiple of a row's slope to its bundle's own columns. */
  function pull({ width, local }: IBundle, g: number, r: number, amount: number): void {
    const { slopes } = groups[g]!;
    for (let i: number = 0; i < width; ++i) local[i]! += amount * slopes[r * width + i]!;
  }
  /** Carry a bundle's own columns to the variables that they read. */
  function spread({ sums, local }: IBundle, out: Float64Array): void {
    for (const { from, size, start, weight } of sums)
      for (let i: number = 0; i < size; ++i) out[start + i]! += weight * local[from + i]!;
  }
  /** Add the square of a row to its bundle's normal matrix, or take it back. */
  function square({ width }: IBundle, g: number, r: number, sign: number): void {
    const { slopes } = groups[g]!;
    const weight: number = sign * weigh(g, r);
    let length: number = 0;
    for (let i: number = 0; i < width; ++i) if (slopes[r * width + i] !== 0) used[length++] = i;
    for (let i: number = 0; i < length; ++i) {
      const at: number = used[i]!;
      const slope: number = weight * slopes[r * width + at]!;
      for (let j: number = 0; j < length; ++j) normal[at * width + used[j]!]! += slope * slopes[r * width + used[j]!]!;
    }
  }
  /** Bring a bundle's normal matrix into the system, and clear it. */
  function settleSquares({ width, carries }: IBundle): void {
    const { values } = system;
    factored = false;
    for (const { row, column, height, width: size, offset, weight, way } of carries)
      for (let i: number = 0; i < height; ++i) {
        const from: number = (row + i) * width + column;
        if (way !== "turned") for (let j: number = 0; j < size; ++j) values[offset + i * size + j]! += weight * normal[from + j]!;
        if (way !== "same") for (let j: number = 0; j < size; ++j) values[offset + j * height + i]! += weight * normal[from + j]!;
      }
    normal.fill(0, 0, width * width);
  }
  /** Fill the gradient of the model whose rows are given, with the rows that press now. */
  function descendFrom(point: Float64Array, shown: readonly Float64Array[]): void {
    for (let i: number = 0; i < count; ++i) gradient[i] = costs[i]! * point[i]!;
    for (const bundle of bundles) {
      bundle.local.set(bundle.turned);
      for (const g of bundle.members)
        for (let r: number = 0; r < shown[g]!.length; ++r)
          if (pressing[g]![r]) pull(bundle, g, r, weigh(g, r) * shifted(g, r, shown[g]![r]!));
      spread(bundle, gradient);
    }
  }
  /** Forget the model step taken last. */
  function clearStep(): void {
    for (const { bend, moved, turned } of bundles) if (bend) {
      moved.fill(0);
      turned.fill(0);
    }
  }
  /** Fill the gradient and the matrix of the model at the point whose rows are `here`. */
  function assemble(point: Float64Array): void {
    system.values.fill(0);
    for (const [block, from] of diagonal.entries()) {
      const size: number = sizes[block]!;
      for (let i: number = 0; i < size; ++i) system.values[from + i * size + i] = costs[starts[block]!]!;
    }
    for (const bundle of bundles) {
      const { bend, members } = bundle;
      let any: boolean = false;
      for (const g of members) {
        const { kinds } = groups[g]!;
        for (let r: number = 0; r < kinds.length; ++r) {
          pressing[g]![r] = Number(kinds[r] !== ConstrainedRow.atMost || shifted(g, r, here[g]![r]!) > 0);
          if (!pressing[g]![r]) continue;
          square(bundle, g, r, 1);
          any = true;
        }
      }
      if (bend) {
        bend.fill(0);
        for (const g of members) if (pushes[g]!.some((push) => push !== 0)) {
          groups[g]!.bend?.(pushes[g]!, bend);
          any = true;
        }
        for (let i: number = 0; i < bend.length; ++i) normal[i]! += bend[i]!;
      }
      if (any) settleSquares(bundle);
    }
    begin(point);
    descendFrom(point, here);
    kept.values.set(system.values);
    kept.gradient.set(gradient);
    for (const [g, list] of pressing.entries()) kept.pressing[g]!.set(list);
  }
  /** Put the trial at the point, before any step. */
  function begin(point: Float64Array): void {
    for (const [g, rows] of here.entries()) there[g]!.set(rows);
    step.fill(0);
    trial.set(point);
    clearStep();
  }
  /** Bring the trial and the model back to the point. */
  function restore(point: Float64Array): void {
    system.values.set(kept.values);
    gradient.set(kept.gradient);
    for (const [g, list] of kept.pressing.entries()) pressing[g]!.set(list);
    begin(point);
  }
  /** Let some rows of a bundle start or stop pressing. */
  function flip(bundle: IBundle, rows: readonly (readonly [g: number, r: number])[]): void {
    if (!rows.length) return;
    for (const [g, r] of rows) {
      square(bundle, g, r, pressing[g]![r] ? -1 : 1);
      pressing[g]![r] = 1 - pressing[g]![r]!;
    }
    settleSquares(bundle);
  }
  /** Put the rows of the model where the problem reads them at the trial. */
  function correct(): void {
    for (const [g, rows] of read.entries()) there[g]!.set(rows);
    for (const bundle of bundles) flip(bundle, bundle.members.flatMap((g) => [...there[g]!].flatMap((value, r) =>
      groups[g]!.kinds[r] === ConstrainedRow.atMost && (shifted(g, r, value) > 0) !== (pressing[g]![r] === 1)
        ? [[g, r] as const] : [])));
    descendFrom(trial, there);
  }
  /**
   * Move the trial on to the least of the damped model.
   * No inequality changes sides on the last Newton step, so that step is exact.
   * An inequality that rests at zero may change sides by rounding alone, so a
   * step whose loss is lost in rounding is also the last.
   *
   * @param value The merit at the point.
   * @returns Whether the model has a least on the way and the steps sufficed to find it.
   */
  function plan(point: Float64Array, value: number): boolean {
    for (;;) {
      if (steps >= budget) return false;
      ++steps;
      if (!factored && system.factor(damping) >= 0) return false;
      factored = true;
      let slope: number = 0, bend: number = 0;
      for (let i: number = 0; i < count; ++i) way[i] = -gradient[i]! - damping[i]! * step[i]!;
      system.solve(way, way);
      for (let i: number = 0; i < count; ++i) {
        slope += way[i]! * (costs[i]! * trial[i]! + damping[i]! * step[i]!);
        bend += way[i]! * way[i]! * (costs[i]! + damping[i]!);
      }
      const turns: ITurn[] = [];
      for (const { sums, local, width, members, bend: curvature, turned, swung } of bundles) {
        local.fill(0);
        for (const { from, size, start, weight } of sums)
          for (let i: number = 0; i < size; ++i) local[from + i]! += weight * way[start + i]!;
        if (curvature) for (let i: number = 0; i < width; ++i) {
          let sum: number = 0;
          for (let j: number = 0; j < width; ++j) sum += curvature[i * width + j]! * local[j]!;
          swung[i] = sum;
          slope += local[i]! * turned[i]!;
          bend += local[i]! * sum;
        }
        for (const group of members) {
          const { kinds, slopes } = groups[group]!;
          for (let row: number = 0; row < kinds.length; ++row) {
            let rate: number = 0;
            for (let i: number = 0; i < width; ++i) rate += slopes[row * width + i]! * local[i]!;
            rates[group]![row] = rate;
            if (rate === 0) continue;
            const weight: number = weigh(group, row);
            const value: number = shifted(group, row, there[group]![row]!);
            const presses: boolean = pressing[group]![row] === 1;
            if (presses) {
              slope += weight * value * rate;
              bend += weight * rate * rate;
            }
            if (kinds[row] !== ConstrainedRow.atMost || (presses ? rate > 0 : rate < 0)) continue;
            const sign: number = presses ? -weight : weight;
            turns.push({ at: -value / rate, slope: sign * value * rate, bend: sign * rate * rate, group, row });
          }
        }
      }
      // The trial is at the least already, as far as rounding tells.
      if (slope >= 0 && bend >= 0) return true;
      // The slope along the way is straight between two turns. The first zero ends the way.
      turns.sort((a, b) => a.at - b.at);
      const entered: number = slope;
      const end = (): number => bend > 0 ? -slope / bend : Infinity;
      let reach: number = end();
      let crossed: number = 0;
      while (crossed < turns.length && turns[crossed]!.at < reach) {
        const turn: ITurn = turns[crossed++]!;
        slope += turn.slope;
        bend += turn.bend;
        reach = end();
      }
      if (reach === Infinity) return false;
      for (let i: number = 0; i < count; ++i) {
        step[i]! += reach * way[i]!;
        trial[i] = point[i]! + step[i]!;
      }
      for (const { bend: curvature, width, local, moved, turned, swung } of bundles)
        if (curvature) for (let i: number = 0; i < width; ++i) {
          moved[i]! += reach * local[i]!;
          turned[i]! += reach * swung[i]!;
        }
      for (const [g, rate] of rates.entries())
        for (let r: number = 0; r < rate.length; ++r) there[g]![r]! += reach * rate[r]!;
      if (crossed === 0 || -entered * reach <= UNMEASURABLE * value) return true;
      const flipped = new Map<number, number[]>();
      for (const { group, row } of turns.slice(0, crossed)) {
        const list: number[] | undefined = flipped.get(group);
        if (list) list.push(row);
        else flipped.set(group, [row]);
      }
      for (const bundle of bundles)
        flip(bundle, bundle.members.flatMap((g) => (flipped.get(g) ?? []).map((r) => [g, r] as const)));
      descendFrom(trial, there);
    }
  }
  /**
   * Plan a step no longer than the region, with as little damping as that takes.
   *
   * The damping is a root of `1 / region - 1 / length`, which is nearly straight
   * in it. Newton steps find it between a damping that leaves the step too long
   * and one that leaves it too short. Each goes on from the step before, whose
   * rows press nearly alike. Where the steps run out first, the last step is
   * shortened to the region.
   *
   * Far from what the rows ask for, their curvature can leave the model without a
   * least. A greater damping gives it one, and a step under the first that does
   * may be shorter than the region.
   *
   * @reference SciPy v1.15.3, `scipy/optimize/_lsq/common.py`,
   *   `solve_lsq_trust_region`, for the bounds and the start between them, and
   *   `scipy/optimize/_trustregion_exact.py`, `IterativeSubproblem`, for the
   *   Newton step from a Cholesky factor, its tolerance, and the damping that a
   *   failed factorization raises.
   * @returns The length of the step, or zero where the steps ran out before one
   *   was found.
   */
  function planWithin(point: Float64Array, value: number): number {
    let slope: number = 0;
    for (let i: number = 0; i < count; ++i) slope += gradient[i]! * gradient[i]!;
    /** Dampings that leave the step too long or without a least, none below zero, and too short. */
    let low: number = -1, high: number = Math.sqrt(slope) / region;
    /** The first damping that gave the model a least, none while it had one. */
    let raised: number = -1;
    /** Try a damping, which nothing bounds once it passes what a model with a least would need. */
    function damp(next: number): void {
      damped = next;
      if (damped >= high) high = Infinity;
    }
    if (damped >= high) damp(Math.max(1e-3 * high, needed / 10));
    for (;;) {
      damping.fill(damped + floor);
      factored = false;
      if (!plan(point, value)) {
        if (steps >= budget) return 0;
        restore(point);
        if (floor === 0) {
          // Rounding alone may have taken the least away.
          floor = Number.EPSILON * system.values.reduce((most, entry) => Math.max(most, Math.abs(entry)), 0);
          continue;
        }
        low = damped;
        damp(Math.max(10 * damped, 1e-3 * Math.sqrt(slope) / region));
        raised = needed = damped;
        continue;
      }
      let square: number = 0;
      for (let i: number = 0; i < count; ++i) square += step[i]! * step[i]!;
      const length: number = Math.sqrt(square);
      if (Math.abs(length - region) <= SLACK * region || (length < region && (damped === 0 || damped === raised))) return length;
      if (steps >= budget) {
        if (length > region) shorten(point, region / length);
        return Math.min(length, region);
      }
      if (length > region) low = damped;
      else high = damped;
      system.solve(step, way);
      let fall: number = 0;
      for (let i: number = 0; i < count; ++i) fall += step[i]! * way[i]!;
      damped += square / fall * (length - region) / region;
      if (damped <= 0 && low < 0) damped = 0;
      else if (damped <= low || damped >= high)
        damped = high === Infinity ? 10 * low : Math.max(1e-3 * high, Math.sqrt(Math.max(0, low) * high));
      descendFrom(trial, there);
    }
  }
  /** Take back all but a share of the step. */
  function shorten(point: Float64Array, share: number): void {
    for (let i: number = 0; i < count; ++i) {
      step[i]! *= share;
      trial[i] = point[i]! + step[i]!;
    }
    for (const [g, rows] of here.entries())
      for (let r: number = 0; r < rows.length; ++r) there[g]![r] = rows[r]! + share * (there[g]![r]! - rows[r]!);
    for (const { bend, moved, turned, width } of bundles) if (bend) for (let i: number = 0; i < width; ++i) {
      moved[i]! *= share;
      turned[i]! *= share;
    }
  }
  /**
   * Whether the violation is stationary under the rows that hold.
   *
   * Those rows press with their forces, as in the first-order conditions of the
   * least violation subject to them. What is left of the violation's slope is
   * judged by what it can still gain: over a change of one, half of a variable's
   * range, less than the size that counts as met.
   */
  function stuck(): boolean {
    gradient.fill(0);
    let size: number = 0;
    for (const bundle of bundles) {
      bundle.local.fill(0);
      for (const g of bundle.members) {
        const { kinds, values } = groups[g]!;
        const holds: boolean = missed(g) <= FEASIBLE;
        for (let r: number = 0; r < values.length; ++r) {
          if (kinds[r] === ConstrainedRow.preferred) continue;
          const value: number = holds ? shifted(g, r, values[r]!) : values[r]!;
          if (kinds[r] === ConstrainedRow.atMost && value <= 0) continue;
          pull(bundle, g, r, penalties[g]! * value);
          if (!holds) size += (penalties[g]! * value) ** 2;
        }
      }
      spread(bundle, gradient);
    }
    let square: number = 0;
    for (let i: number = 0; i < count; ++i) square += gradient[i]! * gradient[i]!;
    return Math.sqrt(square) <= FEASIBLE * Math.sqrt(size);
  }

  /**
   * Descend from a point.
   *
   * @param start The starting point, with what an earlier descent found.
   * @param limit The Newton steps that the whole descent may take. Each solves the
   *   system once and factors it at most once, so they bound the time.
   */
  return function descend(start: IConstrainedStart, limit: number): IConstrainedOutcome {
    steps = 0;
    budget = limit;
    let point: Float64Array = Float64Array.from(start.point);
    forces = groups.map(({ values }, g) => start.held?.[g]
      ? Float64Array.from(start.held[g].forces) : new Float64Array(values.length));
    for (let g: number = 0; g < groups.length; ++g) penalties[g] = start.held?.[g]?.penalty ?? FIRST_PENALTY;
    /** How well each group must hold for its multipliers to move. */
    const near: Float64Array = penalties.map(entry);
    /** What each group was missed by when its penalty was last raised. */
    const left: Float64Array = new Float64Array(groups.length).fill(Infinity);
    let trials: number = 0;
    problem.read(point);
    weighForces(read, (g) => !!start.held?.[g]);
    const end = (termination: IConstrainedOutcome["termination"]): IConstrainedOutcome => ({
      termination, point, violation: violation(), trials, steps,
      held: forces.map((list, g) => ({ forces: list, penalty: penalties[g]! })),
    });
    /** Take the point read last as the point of the next step. */
    function settle(): void {
      for (const [g, rows] of read.entries()) here[g]!.set(rows);
      problem.slope();
      assemble(point);
    }
    /**
     * Read the trial and correct it while it gains less than half of what the
     * model foretold and each correction lowers the merit further.
     *
     * @returns The lowest merit read. Where it is worth a step, `best` holds its
     *   point and the rows push with the forces of its model.
     */
    function attempt(value: number, foretold: number, best: Float64Array): number {
      let least: number = Infinity;
      for (let corrections: number = 0; ; ++corrections) {
        ++trials;
        problem.read(trial);
        const reached: number = merit(trial, read);
        if (reached >= least) break;
        least = reached;
        if (value - least > ACCEPTED * foretold) {
          best.set(trial);
          weighForces(there, () => true);
        }
        if (value - least >= foretold / 2 || corrections === CORRECTIONS || steps >= budget) return least;
        correct();
        if (!plan(point, value)) return least;
      }
      // The last correction was worse, and the problem goes on from the one before.
      if (value - least > ACCEPTED * foretold) problem.read(best);
      return least;
    }
    for (;;) {
      let value: number = merit(point, read);
      settle();
      region = farthest;
      damped = needed = floor = 0;
      while (gradient.some((value, i) => Math.abs(value) > STATIONARY * costs[i]!)) {
        const length: number = steps < budget ? planWithin(point, value) : 0;
        if (length === 0) {
          problem.read(point);
          return end(violation() <= FEASIBLE ? "solved" : "undecided");
        }
        const foretold: number = value - foretell();
        if (foretold <= UNMEASURABLE * value) break;
        const best: Float64Array = new Float64Array(count);
        const next: number = attempt(value, foretold, best);
        const gain: number = (value - next) / foretold;
        const former: number = region;
        if (gain < 1 / 4) region = length / 4;
        else if (gain > 3 / 4 && length > 0.95 * region) region = Math.min(farthest, 2 * region);
        damped *= former / region;
        const settled: boolean = length <= STATIONARY || (gain > 1 / 4 && value - next <= SETTLED * value);
        if (gain > ACCEPTED) {
          point = best;
          value = next;
          if (!settled) settle();
        } else restore(point);
        if (settled) break;
      }
      problem.read(point);
      if (violation() <= FEASIBLE) return end("solved");
      const failed: number[] = [];
      for (const [g, { kinds, values }] of groups.entries()) {
        if (missed(g) > near[g]!) {
          failed.push(g);
          continue;
        }
        for (let r: number = 0; r < values.length; ++r) {
          if (kinds[r] === ConstrainedRow.preferred) continue;
          const force: number = penalties[g]! * shifted(g, r, values[r]!);
          forces[g]![r] = kinds[r] === ConstrainedRow.atMost ? Math.max(0, force) : force;
        }
        near[g] = Math.max(FEASIBLE, near[g]! * powBinary64(penalties[g]!, -0.9));
      }
      if (!failed.length) continue;
      problem.slope();
      // What a penalty leaves falls with it. Where a tenfold one took next to nothing, all further ones take less.
      if (stuck() || failed.every((g) => Math.abs(left[g]! - missed(g)) <= FEASIBLE)) return end("infeasible");
      if (failed.every((g) => penalties[g]! >= GREATEST_PENALTY)) return end("undecided");
      for (const g of failed) {
        left[g] = missed(g);
        penalties[g] = Math.min(GREATEST_PENALTY, 10 * penalties[g]!);
        near[g] = entry(penalties[g]!);
      }
    }
  };
}

/** How well a group must hold at first under a penalty, as in algorithm 17.4 of Nocedal and Wright. */
function entry(penalty: number): number {
  return Math.max(FEASIBLE, 0.1 * powBinary64(penalty, -0.1));
}
