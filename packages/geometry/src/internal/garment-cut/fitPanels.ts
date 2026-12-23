import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { solveDenseSystem } from "../dense-linear-algebra/solveDenseSystem";
import type { ICutChart } from "./ICutChart";
import type { ICutInput } from "./ICutInput";
import { cutAmount } from "./cutAmount";
import { cutPresent } from "./cutPresent";
import { draftPanel } from "./draftPanel";

// SciPy e29dcb65a204 scipy/optimize/_zeros_py.py:10,109,300-336
// and tests/test_zeros.py:246. Use the Newton step with an estimated
// Jacobian (_numdiff.py:138) for coupled constraints. Require the actual
// length residual, in metres, to converge even when a step stagnates.
export function fitPanels(
  garment: ICutInput["garment"],
  values: Map<string, number>,
): Map<string, ICutChart> {
  const pieces: Map<string, IAutoMovieGarmentDeclaration.IPiece> = new Map();
  for (const piece of garment.pieces) {
    if (pieces.has(piece.id)) throw new RangeError(`Repeated piece ${piece.id}`);
    pieces.set(piece.id, piece);
  }
  if (!pieces.size) throw new RangeError("A pattern needs at least one piece");
  const pending: Set<string> = new Set();
  for (const unknown of garment.unknowns ?? []) {
    if (!unknown.id || values.has(unknown.id)) throw new RangeError(`Invalid unknown ${unknown.id}`);
    values.set(unknown.id, cutAmount(values, unknown.from ?? 0));
    pending.add(unknown.id);
  }
  const cache: Map<string, ICutChart> = new Map();
  const steps: IAutoMovieGarmentDeclaration.IFitting[] = (garment.solve ?? []).filter(({ when }) => cutPresent(values, when));
  const fitted: Set<string> = new Set(steps.flatMap(({ unknowns }) => unknowns));
  for (const { unknowns } of garment.solve ?? [])
    for (const name of unknowns) if (!fitted.has(name)) pending.delete(name);
  for (const step of steps) {
    const names: readonly string[] = step.unknowns;
    if (!names.length || !step.lengths.length || (step.first ? names.length !== 1 : names.length !== step.lengths.length))
      throw new RangeError("A fitting needs as many equations as unknowns, or one first-fit variable");
    for (const name of names)
      if (!pending.delete(name)) throw new RangeError(`Unknown ${name} must be solved exactly once`);
    for (let iteration: number = 0; iteration < 50; ++iteration) {
      const errors: number[] = residuals(step);
      if (errors.every((n: number): boolean => Math.abs(n) <= 2e-12)) break;
      const rows: number[][] = errors.map((): number[] => []);
      for (const name of names) {
        const initial: number = values.get(name)!;
        const h: number = Math.sqrt(Number.EPSILON) * Math.max(1, Math.abs(initial));
        values.set(name, initial + h);
        cache.clear();
        const shifted: number[] = residuals(step);
        values.set(name, initial);
        for (const [i, row] of rows.entries())
          row.push((shifted[i]! - errors[i]!) / ((initial + h) - initial));
      }
      const delta: number[] | null = solveDenseSystem(rows, errors);
      if (!delta) throw new RangeError(`Singular length constraints for ${names.join(", ")}`);
      for (const [i, name] of names.entries()) values.set(name, values.get(name)! - delta[i]!);
      cache.clear();
    }
    if (!residuals(step).every((n: number): boolean => Math.abs(n) <= 2e-12))
      throw new RangeError(`Cannot fit ${names.join(", ")}: residuals ${residuals(step).join(", ")} m`);
  }
  for (const unknown of garment.unknowns ?? []) {
    const value: number = values.get(unknown.id)!;
    if (pending.has(unknown.id) || value <= cutAmount(values, unknown.above ?? 0)
      || value >= cutAmount(values, unknown.below))
      throw new RangeError(`Unsolved or out-of-range unknown ${unknown.id}`);
  }
  for (const step of steps)
    for (const length of step.lengths)
      if (Math.abs(residual(length)) > 2e-12)
        throw new RangeError(`A later fitting changed the lengths for ${step.unknowns.join(", ")}`);
  const charts: Map<string, ICutChart> = new Map();
  for (const name of pieces.keys()) charts.set(name, chart(name));
  return charts;

  function chart(name: string): ICutChart {
    const previous: ICutChart | undefined = cache.get(name);
    if (previous) return previous;
    const piece: IAutoMovieGarmentDeclaration.IPiece | undefined = pieces.get(name);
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
      if (value === undefined) throw new RangeError(`Unknown fitting run ${ref.piece}.${ref.run}`);
      length += value;
    }
    return length;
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
