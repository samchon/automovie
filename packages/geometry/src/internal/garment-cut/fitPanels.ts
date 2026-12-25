import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { solveDenseSystem } from "../dense-linear-algebra/solveDenseSystem";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { ICutChart } from "./ICutChart";
import type { ICutInput } from "./ICutInput";
import { cutAmount } from "./cutAmount";
import { cutPresent } from "./cutPresent";
import { draftPanel } from "./draftPanel";

// SciPy e29dcb65a204 scipy/optimize/_zeros_py.py:300-336. Use the Newton step
// with an estimated Jacobian (_numdiff.py:138) for coupled constraints. Halve a
// step that brings less than half of what the tangents promise (Dennis and
// Schnabel, Numerical Methods for Unconstrained Optimization and Nonlinear
// Equations, 1983, 6.3), so that the error falls with every step. The fit ends
// when every length holds within its own rounding. Where no step helps, the unknowns
// stay at the last values, which miss the lengths least, and the miss is told.
/**
 * @reference [SciPy](https://github.com/scipy/scipy): the Newton step and the estimated
 * Jacobian
 */
export function fitPanels(
  garment: ICutInput["garment"],
  values: Map<string, number>,
): { charts: Map<string, ICutChart>; faults: string[] } {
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
  const cache: Map<string, ICutChart> = new Map();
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
      faults.push("A fitting needs as many equations as unknowns, or one first-fit variable");
      continue;
    }
    const again: string[] = names.filter((name) => !pending.delete(name));
    if (again.length) {
      failed.add(step);
      faults.push(...again.map((name) => `Unknown ${name} must be solved exactly once`));
      continue;
    }
    while (
      !(step.first
        ? residuals(step)[0] === 0 || step.lengths.some(holds)
        : step.lengths.every(holds))
    ) {
      const errors: number[] = residuals(step);
      const rows: number[][] = errors.map((): number[] => []);
      for (const name of names) {
        const initial: number = values.get(name)!;
        const h: number = Math.sqrt(Number.EPSILON) *
          Math.max(1, Math.abs(initial));
        values.set(name, initial + h);
        cache.clear();
        const shifted: number[] = residuals(step);
        values.set(name, initial);
        for (const [i, row] of rows.entries())
          row.push((shifted[i]! - errors[i]!) / ((initial + h) - initial));
      }
      const delta: number[] | null = solveDenseSystem(rows, errors);
      if (!delta) {
        cache.clear();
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
        cache.clear();
        const moved: boolean = names.some(
          (name, i) => values.get(name) !== starts[i],
        );
        if (!moved) stuck = true;
        if (stuck || reaches((1 - share / 2) * size)) break;
      }
      if (stuck) {
        failed.add(step);
        faults.push(`Cannot fit ${names.join(", ")}: residuals ${errors.join(", ")} m`);
        break;
      }
    }

    /** Whether the pieces can be drawn with these values and miss by no more than this. */
    function reaches(size: number): boolean {
      try {
        return largest(residuals(step)) <= size;
      } catch (error) {
        // A step can run past what a piece can be drawn with, such as a dart beyond its run.
        if (error instanceof RangeError) return false;
        throw error;
      }
    }
  }
  for (const unknown of garment.unknowns ?? []) {
    const value: number = values.get(unknown.id)!;
    if (pending.has(unknown.id) || value <= cutAmount(values, unknown.above ?? 0)
      || value >= cutAmount(values, unknown.below))
      faults.push(`Unsolved or out-of-range unknown ${unknown.id}`);
  }
  // A fitting that failed has told its own lengths already.
  for (const step of steps) if (!failed.has(step))
    for (const length of step.lengths)
      if (!holds(length))
        faults.push(`A later fitting changed the lengths for ${step.unknowns.join(", ")}`);
  const charts: Map<string, ICutChart> = new Map();
  for (const name of pieces.keys()) charts.set(name, chart(name));
  return { charts, faults };

  function chart(name: string): ICutChart {
    const previous: ICutChart | undefined = cache.get(name);
    if (previous) return previous;
    const piece: IAutoMovieGarmentDeclaration.IPiece | undefined = pieces.get(
      name,
    );
    if (!piece) throw new RangeError(`Unknown piece ${name}`);
    const current: ICutChart = draftPanel(piece, values);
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

function largest(errors: readonly number[]): number {
  return errors.reduce((most, error) => Math.max(most, Math.abs(error)), 0);
}
