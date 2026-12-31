import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { solveDenseSystem } from "../dense-linear-algebra/solveDenseSystem";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { ICutChart } from "./ICutChart";
import type { ICutInput } from "./ICutInput";
import type { ICutSource } from "./ICutSource";
import { cutAmount } from "./cutAmount";
import { cutPresent } from "./cutPresent";
import { draftPanel } from "./draftPanel";

// SciPy e29dcb65a204 scipy/optimize/_zeros_py.py:300-336. Use damped Newton steps
// with a finite-difference Jacobian for coupled length constraints. Halve any
// step that achieves less than half of its linearized reduction (Dennis and
// Schnabel 1983, section 6.3). The fit ends when every length holds within its
// own rounding (`weldDistance(2 * own)` <= `cutNear`) or when the iteration
// budget is exhausted, leaving the unknowns at the least-residual iterate.
/**
 * Solve the unknowns of a garment and draw its pieces with them.
 *
 * A fitting whose pieces cannot be drawn with its starting values fails by itself. Its unknowns
 * keep these values, and the other fittings go on. A length can end where a value stops being
 * one that a piece can be drawn with, so each difference is taken upwards, or downwards where
 * only that can be drawn.
 *
 * @reference [SciPy](https://github.com/scipy/scipy): Newton step with finite-difference Jacobian
 * @returns The drawn pieces, why fittings failed, and why pieces cannot be drawn with the last
 *   values.
 */
export function fitPanels(
  garment: ICutInput["garment"],
  values: Map<string, number>,
): { charts: Map<string, ICutChart>; faults: string[]; undrawn: string[] } {
  const faults: string[] = [];
  const failed: Set<IAutoMovieGarmentDeclaration.IFitting> = new Set();
  const pieces: Map<string, IAutoMovieGarmentDeclaration.IPiece> = new Map();
  for (const piece of garment.pieces) {
    if (pieces.has(piece.id))
      throw new RangeError(`Repeated piece ${piece.id}`);
    pieces.set(piece.id, piece);
  }
  if (!pieces.size) throw new RangeError("A pattern needs at least one piece");
  const pending: Set<string> = new Set();
  for (const unknown of garment.unknowns ?? []) {
    if (!unknown.id || values.has(unknown.id)) {
      faults.push(`Invalid unknown ${unknown.id}`);
      continue;
    }
    values.set(unknown.id, cutAmount(values, unknown.from ?? 0));
    pending.add(unknown.id);
  }
  /** The drafting of each piece, which keeps what a changed unknown does not reach. */
  const drafts: Map<string, (values: ICutSource<number>) => ICutChart> = new Map();
  const cache: Map<string, ICutChart> = new Map();
  const panelDeps: Map<string, Set<string>> = new Map();

  function invalidateFor(changed: readonly string[]): void {
    for (const [panelId, deps] of panelDeps) {
      for (const name of changed) {
        if (deps.has(name)) {
          cache.delete(panelId);
          break;
        }
      }
    }
  }

  const steps: IAutoMovieGarmentDeclaration.IFitting[] = (garment.solve ?? []).filter(
    ({ when }) => cutPresent(values, when),
  );
  const fitted: Set<string> = new Set(
    steps.flatMap(({ unknowns }) => unknowns),
  );
  for (const { unknowns } of garment.solve ?? [])
    for (const name of unknowns) if (!fitted.has(name)) pending.delete(name);
  for (const step of steps) {
    const names: readonly string[] = step.unknowns;
    if (
      !names.length ||
      !step.lengths.length ||
      (step.first ? names.length !== 1 : names.length !== step.lengths.length)
    ) {
      failed.add(step);
      faults.push(
        "A fitting needs as many equations as unknowns, or one first-fit variable",
      );
      continue;
    }
    const again: string[] = names.filter((name) => !pending.delete(name));
    if (again.length) {
      failed.add(step);
      faults.push(
        ...again.map((name) => `Unknown ${name} must be solved exactly once`),
      );
      continue;
    }
    let iteration: number = 0;
    let converged: boolean = false;
    while (iteration < MAX_FIT_ITERATIONS) {
      const errors: number[] | RangeError = tryResiduals(step);
      if (errors instanceof RangeError) {
        failed.add(step);
        faults.push(`Cannot fit ${names.join(", ")}: ${errors.message}`);
        break;
      }
      const done: boolean = step.first
        ? errors[0] === 0 || step.lengths.some(holds)
        : step.lengths.every(holds);
      if (done) {
        converged = true;
        break;
      }
      ++iteration;
      const rows: number[][] = errors.map((): number[] => []);
      let blocked: string | undefined;
      for (const name of names) {
        const slopes: number[] | RangeError = differ(step, name, errors);
        if (slopes instanceof RangeError) {
          blocked = `Cannot fit ${names.join(", ")}: no piece can be drawn beside ${name} = ${values.get(name)!}: ${slopes.message}`;
          break;
        }
        for (const [i, row] of rows.entries()) row.push(slopes[i]!);
      }
      if (blocked !== undefined) {
        failed.add(step);
        faults.push(blocked);
        break;
      }
      const delta: number[] | null = solveDenseSystem(rows, errors);
      if (!delta) {
        invalidateFor(names);
        failed.add(step);
        faults.push(`Singular length constraints for ${names.join(", ")}`);
        break;
      }
      const starts: number[] = names.map((name) => values.get(name)!);
      const size: number = largest(errors);
      let stuck: boolean = false;
      for (let share: number = 1;; share /= 2) {
        for (const [i, name] of names.entries())
          values.set(name, starts[i]! - share * delta[i]!);
        invalidateFor(names);
        const moved: boolean = names.some(
          (name, i) => values.get(name) !== starts[i],
        );
        if (!moved) stuck = true;
        if (stuck || reaches((1 - share / 2) * size)) break;
      }
      if (stuck) {
        failed.add(step);
        faults.push(
          `Cannot fit ${names.join(", ")}: residuals ${errors.join(", ")} m`,
        );
        break;
      }
    }
    if (!converged && !failed.has(step)) {
      const finalDone: boolean = step.first
        ? residuals(step)[0] === 0 || step.lengths.some(holds)
        : step.lengths.every(holds);
      if (!finalDone) {
        failed.add(step);
        const remaining: number[] = residuals(step);
        faults.push(
          `Cannot fit ${names.join(", ")} within ${MAX_FIT_ITERATIONS} iterations: residuals ${remaining.join(", ")} m`,
        );
      }
    }

    /** Whether the pieces can be drawn with these values and miss by no more than this. */
    function reaches(size: number): boolean {
      // A step can run past what a piece can be drawn with, such as a dart beyond its run.
      const errors: number[] | RangeError = tryResiduals(step);
      return !(errors instanceof RangeError) && largest(errors) <= size;
    }
  }
  for (const unknown of garment.unknowns ?? []) {
    const value: number = values.get(unknown.id)!;
    if (pending.has(unknown.id) || value <= cutAmount(values, unknown.above ?? 0)
      || value >= cutAmount(values, unknown.below))
      faults.push(`Unsolved or out-of-range unknown ${unknown.id}`);
  }
  const charts: Map<string, ICutChart> = new Map();
  const undrawn: string[] = [];
  for (const name of pieces.keys())
    try {
      charts.set(name, chart(name));
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      undrawn.push(error.message);
    }
  // A fitting that failed has told its own lengths already, and a piece that cannot be drawn has none.
  if (!undrawn.length)
    for (const step of steps) if (!failed.has(step))
      for (const length of step.lengths)
        if (!holds(length))
          faults.push(`A later fitting changed the lengths for ${step.unknowns.join(", ")}`);
  return { charts, faults, undrawn };

  /** How the residuals change with one unknown, or why no piece can be drawn on either side of its value. */
  function differ(
    step: IAutoMovieGarmentDeclaration.IFitting,
    name: string,
    errors: readonly number[],
  ): number[] | RangeError {
    const initial: number = values.get(name)!;
    const h: number = Math.sqrt(Number.EPSILON) *
      Math.max(1, Math.abs(initial));
    let shifted: number[] | RangeError = [];
    let moved: number = initial;
    for (const next of [initial + h, initial - h]) {
      moved = next;
      values.set(name, moved);
      invalidateFor([name]);
      shifted = tryResiduals(step);
      if (!(shifted instanceof RangeError)) break;
    }
    values.set(name, initial);
    invalidateFor([name]);
    return shifted instanceof RangeError
      ? shifted
      : shifted.map((value, i) => (value - errors[i]!) / (moved - initial));
  }

  /** The residuals with the present values, or why a piece cannot be drawn with them. */
  function tryResiduals(
    step: IAutoMovieGarmentDeclaration.IFitting,
  ): number[] | RangeError {
    try {
      return residuals(step);
    } catch (error) {
      if (error instanceof RangeError) return error;
      throw error;
    }
  }

  function chart(name: string): ICutChart {
    const previous: ICutChart | undefined = cache.get(name);
    if (previous) return previous;
    const piece: IAutoMovieGarmentDeclaration.IPiece | undefined = pieces.get(
      name,
    );
    if (!piece) throw new RangeError(`Unknown piece ${name}`);
    const deps: Set<string> = new Set();
    let draw: ((values: ICutSource<number>) => ICutChart) | undefined = drafts.get(name);
    if (!draw) drafts.set(name, draw = draftPanel(piece));
    const current: ICutChart = draw({
      get: (key) => {
        deps.add(key);
        return values.get(key);
      },
    });
    panelDeps.set(name, deps);
    cache.set(name, current);
    return current;
  }

  function sum(runs: readonly IAutoMovieGarmentDeclaration.IRunName[]): number {
    let length: number = 0;
    for (const ref of runs) {
      if (!cutPresent(values, ref.when)) continue;
      const value: number | undefined = chart(ref.piece).lengths.get(ref.run);
      if (value === undefined)
        throw new RangeError(`Unknown fitting run ${ref.piece}.${ref.run}`);
      length += value;
    }
    return length;
  }

  /** Whether a length is met within the rounding of the lengths it adds. */
  function holds(length: IAutoMovieGarmentDeclaration.ILength): boolean {
    const own: number = sum(length.runs);
    return Math.abs(residual(length)) <= weldDistance(2 * own);
  }

  function residual(length: IAutoMovieGarmentDeclaration.ILength): number {
    return sum(length.runs) - (typeof length.equals === "object"
      ? sum(length.equals.runs) + cutAmount(values, length.equals.plus ?? 0)
      : cutAmount(values, length.equals));
  }

  function residuals(step: IAutoMovieGarmentDeclaration.IFitting): number[] {
    const result: number[] = step.lengths.map(residual);
    if (!step.first) return result;
    const low: number = Math.min(...result);
    const high: number = Math.max(...result);
    return [low > 0 ? low : high < 0 ? high : 0];
  }
}

const MAX_FIT_ITERATIONS: number = 64;

function largest(errors: readonly number[]): number {
  return errors.reduce((most, error) => Math.max(most, Math.abs(error)), 0);
}
