import { powBinary64 } from "../binary64/binary64Operations";
import { prepareBlockCholesky } from "../block-cholesky/prepareBlockCholesky";
import { ConstrainedRow } from "./ConstrainedRow";
import type { IConstrainedOutcome } from "./IConstrainedOutcome";
import type { IConstrainedProblem } from "./IConstrainedProblem";

/** The largest row value that counts as met, in row scales. */
const FEASIBLE: number = 0.01;
/** The largest gradient that counts as stationary, in variable scales. */
const STATIONARY: number = 1e-3;
/** The penalty past which a remaining violation is judged. */
const GREATEST_PENALTY: number = 1e6;
/** Share of the violation that a unit change must remove to count as a slope. */
const FLAT: number = 0.01;
/** Share of the merit whose loss in one step ends a round. */
const SETTLED: number = Math.sqrt(Number.EPSILON);
/** Share of the merit below which a predicted loss is lost in rounding. */
const UNMEASURABLE: number = powBinary64(Number.EPSILON, 0.75);

/** Where an inequality starts or stops pressing on the way of a model step. */
interface ITurn {
  readonly at: number;
  /** What it adds to the slope and to the curvature from there on. */
  readonly slope: number;
  readonly bend: number;
}

/**
 * Prepare a proximal augmented-Lagrangian descent over inequalities.
 *
 * The outer loop is the bound-constrained Lagrangian update of Nocedal and
 * Wright, Numerical Optimization (2006), algorithm 17.4: a round that is
 * feasible enough moves the multipliers, any other raises the penalty. An
 * inequality enters the merit only while its shifted value is positive
 * (equation 17.65), so a met row costs nothing and still counts when it is
 * about to fail.
 *
 * The inner loop is Levenberg-Marquardt with the damping update of Ceres Solver
 * (`ceres-solver`, `internal/ceres/levenberg_marquardt_strategy.cc`,
 * StepAccepted and StepRejected, BSD-3-Clause). Its model follows every row by
 * its slope and keeps an inequality one-sided, so a step sees a met row that it
 * is about to break. A model that drops met rows walks into them at every
 * other step and is damped to a crawl. The model is convex and piecewise
 * quadratic, and is solved by Newton steps with the exact line search of ProxQP
 * (`Simple-Robotics/proxsuite@4502e732b9`, BSD-2-Clause,
 * `include/proxsuite/proxqp/dense/linesearch.hpp:313-540`). It reads no
 * geometry. Each Newton step factors one symmetric positive definite matrix
 * whose blocks follow the rows.
 *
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
  const pairs: [number, number][] = [];
  for (const { blocks } of groups)
    for (const [i, a] of blocks.entries())
      for (const b of blocks.slice(0, i)) pairs.push([a, b]);
  const system = prepareBlockCholesky({ sizes, pairs });
  const diagonal: number[] = sizes.map((_, block) => system.offset(block, block));
  // Where each column of a group's slopes lies, and in which block.
  const layouts = groups.map(({ blocks, kinds }) => {
    const variable: number[] = [], block: number[] = [], within: number[] = [];
    for (const [order, id] of blocks.entries())
      for (let i: number = 0; i < sizes[id]!; ++i) {
        variable.push(starts[id]! + i);
        block.push(order);
        within.push(i);
      }
    const offsets = blocks.map((row) => blocks.map((column) =>
      row >= column ? system.offset(row, column) : -1));
    return { variable, block, within, offsets, width: variable.length,
      ids: blocks, rows: kinds.length, used: new Int32Array(variable.length) };
  });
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

  /** The shifted value a row adds to the merit, zero for a met inequality. */
  function pressed(kind: number, value: number, force: number, penalty: number): number {
    if (kind === ConstrainedRow.preferred) return value;
    const shifted: number = value + force / penalty;
    return kind === ConstrainedRow.atMost && shifted < 0 ? 0 : shifted;
  }
  function merit(point: Float64Array, rows: readonly Float64Array[], forces: readonly Float64Array[], penalty: number): number {
    let sum: number = 0;
    for (let i: number = 0; i < count; ++i) sum += costs[i]! * point[i]! * point[i]!;
    for (const [g, { kinds }] of groups.entries())
      for (let r: number = 0; r < kinds.length; ++r) {
        const value: number = pressed(kinds[r]!, rows[g]![r]!, forces[g]![r]!, penalty);
        sum += (kinds[r] === ConstrainedRow.preferred ? 1 : penalty) * value * value;
      }
    return sum / 2;
  }
  function violation(): number {
    let most: number = 0;
    for (const { kinds, values } of groups)
      for (let r: number = 0; r < values.length; ++r) {
        if (kinds[r] === ConstrainedRow.preferred) continue;
        const miss: number = kinds[r] === ConstrainedRow.atMost ? values[r]! : Math.abs(values[r]!);
        if (miss > most) most = miss;
      }
    return most;
  }
  /** Fill the gradient and the matrix of the merit at a point whose rows are given. */
  function assemble(point: Float64Array, shown: readonly Float64Array[], forces: readonly Float64Array[], penalty: number): void {
    system.values.fill(0);
    for (let i: number = 0; i < count; ++i) gradient[i] = costs[i]! * point[i]!;
    for (const [block, from] of diagonal.entries()) {
      const size: number = sizes[block]!;
      for (let i: number = 0; i < size; ++i) system.values[from + i * size + i] = costs[starts[block]!]!;
    }
    for (const [g, { kinds, slopes }] of groups.entries()) {
      const { variable, block, within, offsets, width, ids, rows, used } = layouts[g]!;
      for (let r: number = 0; r < rows; ++r) {
        const kind: number = kinds[r]!;
        const value: number = pressed(kind, shown[g]![r]!, forces[g]![r]!, penalty);
        if (kind === ConstrainedRow.atMost && value === 0) continue;
        const weight: number = kind === ConstrainedRow.preferred ? 1 : penalty;
        const row: number = r * width;
        let length: number = 0;
        for (let i: number = 0; i < width; ++i) if (slopes[row + i] !== 0) used[length++] = i;
        for (let i: number = 0; i < length; ++i) {
          const a: number = used[i]!;
          const slope: number = weight * slopes[row + a]!;
          gradient[variable[a]!]! += slope * value;
          const first: number = block[a]!;
          for (let j: number = 0; j <= i; ++j) {
            const b: number = used[j]!;
            const second: number = block[b]!;
            const product: number = slope * slopes[row + b]!;
            const offset: number = offsets[first]![second]!;
            if (offset >= 0) system.values[offset + within[a]! * sizes[ids[second]!]! + within[b]!]! += product;
            else system.values[offsets[second]![first]! + within[b]! * sizes[ids[first]!]! + within[a]!]! += product;
          }
        }
      }
    }
  }
  /**
   * Move the trial to the least of the damped model, from an assembled point.
   * No inequality changes sides on the last Newton step, so that step is exact.
   * An inequality that rests at zero may change sides by rounding alone, so a
   * step whose loss is lost in rounding is also the last.
   *
   * @param value The merit at the point.
   * @returns Whether every matrix on the way had a certain sign.
   */
  function plan(point: Float64Array, forces: readonly Float64Array[], penalty: number, value: number): boolean {
    step.fill(0);
    trial.set(point);
    for (const [g, rows] of here.entries()) there[g]!.set(rows);
    for (;;) {
      if (system.factor(damping) >= 0) return false;
      let slope: number = 0, bend: number = 0;
      for (let i: number = 0; i < count; ++i) way[i] = -gradient[i]! - damping[i]! * step[i]!;
      system.solve(way, way);
      for (let i: number = 0; i < count; ++i) {
        slope += way[i]! * (costs[i]! * trial[i]! + damping[i]! * step[i]!);
        bend += way[i]! * way[i]! * (costs[i]! + damping[i]!);
      }
      const turns: ITurn[] = [];
      for (const [g, { kinds, slopes }] of groups.entries()) {
        const { variable, width, rows } = layouts[g]!;
        for (let r: number = 0; r < rows; ++r) {
          let rate: number = 0;
          for (let i: number = 0; i < width; ++i) rate += slopes[r * width + i]! * way[variable[i]!]!;
          rates[g]![r] = rate;
          if (rate === 0) continue;
          const kind: number = kinds[r]!;
          const weight: number = kind === ConstrainedRow.preferred ? 1 : penalty;
          const shifted: number = there[g]![r]! + (kind === ConstrainedRow.preferred ? 0 : forces[g]![r]! / penalty);
          const presses: boolean = kind !== ConstrainedRow.atMost || shifted > 0;
          if (presses) {
            slope += weight * shifted * rate;
            bend += weight * rate * rate;
          }
          if (kind !== ConstrainedRow.atMost || (presses ? rate > 0 : rate < 0)) continue;
          const sign: number = presses ? -weight : weight;
          turns.push({ at: -shifted / rate, slope: sign * shifted * rate, bend: sign * rate * rate });
        }
      }
      // The slope along the way only grows, so its zero lies in one piece.
      turns.sort((a, b) => a.at - b.at);
      const entered: number = slope;
      let reach: number = -slope / bend;
      let crossed: number = 0;
      while (crossed < turns.length && turns[crossed]!.at < reach) {
        const turn: ITurn = turns[crossed++]!;
        slope += turn.slope;
        bend += turn.bend;
        reach = -slope / bend;
      }
      for (let i: number = 0; i < count; ++i) {
        step[i]! += reach * way[i]!;
        trial[i] = point[i]! + step[i]!;
      }
      for (const [g, rate] of rates.entries())
        for (let r: number = 0; r < rate.length; ++r) there[g]![r]! += reach * rate[r]!;
      if (crossed === 0 || -entered * reach <= UNMEASURABLE * value) return true;
      assemble(trial, there, forces, penalty);
    }
  }
  /**
   * Whether a change of one, half of a variable's range, removes next to none of
   * the violation at the rate it falls here. The rate is compared with the
   * violation and not with the rows' slopes, which vanish at a stretched limb.
   */
  function stuck(): boolean {
    gradient.fill(0);
    let square: number = 0;
    for (const [g, { kinds, values, slopes }] of groups.entries()) {
      const { variable, width, rows } = layouts[g]!;
      for (let r: number = 0; r < rows; ++r) {
        if (kinds[r] === ConstrainedRow.preferred) continue;
        const value: number = values[r]!;
        if (kinds[r] === ConstrainedRow.atMost ? value <= FEASIBLE : Math.abs(value) <= FEASIBLE) continue;
        for (let i: number = 0; i < width; ++i) gradient[variable[i]!]! += slopes[r * width + i]! * value;
        square += value * value;
      }
    }
    return Math.hypot(...gradient) <= FLAT * square;
  }

  /**
   * Descend from a point.
   *
   * @param start The starting point. It is not changed.
   * @param budget The trials the whole descent may spend.
   */
  return function descend(start: Float64Array, budget: number): IConstrainedOutcome {
    let point: Float64Array = Float64Array.from(start);
    const forces: Float64Array[] = perRow();
    let penalty: number = 1;
    // Nocedal and Wright, algorithm 17.4: the tolerances of a round.
    let near: number = 0.1;
    let trials: number = 0;
    problem.read(point);
    const end = (termination: IConstrainedOutcome["termination"]): IConstrainedOutcome =>
      ({ termination, point, violation: violation(), forces, trials });
    /** Take the point read last as the point of the next step. */
    function settle(): void {
      for (const [g, rows] of read.entries()) here[g]!.set(rows);
      problem.slope();
      assemble(point, here, forces, penalty);
    }
    for (;;) {
      let value: number = merit(point, read, forces, penalty);
      let radius: number = 1e4;
      let shrink: number = 2;
      settle();
      while (largest(gradient) > STATIONARY) {
        if (trials === budget) {
          problem.read(point);
          return end(violation() <= FEASIBLE ? "solved" : "undecided");
        }
        ++trials;
        for (const [block, from] of diagonal.entries()) {
          const size: number = sizes[block]!;
          for (let i: number = 0; i < size; ++i)
            damping[starts[block]! + i] = system.values[from + i * size + i]! / radius;
        }
        if (plan(point, forces, penalty, value)) {
          const predicted: number = value - merit(trial, there, forces, penalty);
          problem.read(trial);
          const next: number = merit(trial, read, forces, penalty);
          const gain: number = (value - next) / predicted;
          if (gain > 1e-3) {
            point = Float64Array.from(trial);
            const settled: boolean = value - next <= SETTLED * value;
            value = next;
            radius /= Math.max(1 / 3, 1 - powBinary64(2 * gain - 1, 3));
            shrink = 2;
            settle();
            if (settled) break;
            continue;
          }
          if (predicted <= UNMEASURABLE * value) break;
        }
        assemble(point, here, forces, penalty);
        radius /= shrink;
        shrink *= 2;
      }
      problem.read(point);
      const miss: number = violation();
      if (miss <= FEASIBLE) return end("solved");
      for (const [g, { kinds, values }] of groups.entries())
        for (let r: number = 0; r < values.length; ++r)
          if (kinds[r] !== ConstrainedRow.preferred && miss <= near)
            forces[g]![r] = penalty * pressed(kinds[r]!, values[r]!, forces[g]![r]!, penalty);
      if (miss <= near) {
        near = Math.max(FEASIBLE, near * powBinary64(penalty, -0.9));
        continue;
      }
      problem.slope();
      if (stuck()) return end("infeasible");
      if (penalty >= GREATEST_PENALTY) return end("undecided");
      penalty *= 10;
      near = Math.max(FEASIBLE, powBinary64(penalty, -0.1));
    }
  };
}

function largest(values: Float64Array): number {
  let most: number = 0;
  for (let i: number = 0; i < values.length; ++i) most = Math.max(most, Math.abs(values[i]!));
  return most;
}
