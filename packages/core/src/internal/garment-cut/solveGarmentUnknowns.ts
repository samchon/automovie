import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import { prepareDenseCholesky } from "../dense-linear-algebra/prepareDenseCholesky";
import type { IGarmentDrawing } from "./IGarmentDrawing";
import { createGarmentError } from "./createGarmentError";
import { drawGarmentPiece } from "./drawGarmentPiece";
import { listGarmentDistances } from "./listGarmentDistances";

/**
 * Solve the unknown figures step by step, so that the stated runs have their
 * lengths.
 *
 * SolveSpace `src/system.cpp`, `System::NewtonSolve` (method only): solve the
 * linearized equations and halve the step until the squared residual falls, at
 * most 8 times, for at most 50 steps. With as many equations as unknowns or
 * more, the step comes from the normal equations, as Ceres 70d6efc7c7
 * `internal/ceres/dense_normal_cholesky_solver.cc` takes it, and the
 * derivatives from central differences, with the steps of its
 * `include/ceres/internal/numeric_diff.h`. Here the steps end when no halving
 * lowers the residual, which must then be rounding.
 *
 * FreeSewing 8a8de5a271 (MIT), `designs/titan/src/front.mjs`, fits a leg in
 * ordered steps. Its `seamDelta` and `adaptInseamAndOutseam` are a step marked
 * `first`: while all lengths miss on one side, the nearest is closed.
 */
export function solveGarmentUnknowns(
  declaration: IAutoMovieGarmentDeclaration,
  errors: IAutoMovieArchetypeError[],
  figures: Readonly<Record<string, number>> = {},
): Record<string, number> {
  type Length = IAutoMovieGarmentDeclaration.ILength;
  // A name reads the figure it names.
  const amount = (value: IAutoMovieGarmentDeclaration.Amount): number =>
    typeof value === "number" ? value : figures[value]!;
  const unknowns = declaration.unknowns ?? [];
  // The figures stay as computed; only the unknowns move.
  const solution: Record<string, number> = {
    ...figures,
    ...Object.fromEntries(unknowns.map(({ id, from }) => [id, amount(from ?? 0)])),
  };
  const steps = declaration.solve ?? [];
  for (const { unknowns: ids, lengths, first } of steps) {
    const at = (values: readonly number[]): Record<string, number> => ({
      ...solution,
      ...Object.fromEntries(ids.map((id, i) => [id, values[i]!])),
    });
    const residuals = (values: readonly number[]): number[] => {
      const misses: number[] = measure(lengths, at(values)).map(({ miss }) => miss);
      return first
        ? [misses.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a))]
        : misses;
    };
    let values: number[] = ids.map((id) => solution[id]!);
    if (first) {
      const misses = measure(lengths, solution).map(({ miss }) => Math.sign(miss));
      if (!misses[0] || misses.some((sign) => sign !== misses[0])) continue;
    }
    let residual: number[] = residuals(values);
    for (let step: number = 0; step < 50; ++step) {
      const columns: number[][] = values.map((x, i) => {
        const reach: number = Math.max(Math.sqrt(Number.EPSILON), 1e-6 * Math.abs(x));
        const [more, less] = [1, -1].map((sign) =>
          residuals(values.map((y, j) => (i === j ? y + sign * reach : y))));
        return more!.map((value, e) => (value - less![e]!) / (2 * reach));
      });
      const dot = (a: readonly number[], b: readonly number[]): number =>
        a.reduce((sum, value, i) => sum + value * b[i]!, 0);
      const move = prepareDenseCholesky(columns.map((a) => columns.map((b) => dot(a, b))))
        ?.(columns.map((column) => -dot(column, residual)));
      if (!move) break;
      let next: number[] | null = null;
      for (let tries: number = 0; tries < 8 && !next; ++tries) {
        const trial: number[] = values.map((x, i) => x + move[i]! / powBinary64(2, tries));
        const left: number[] = residuals(trial);
        if (dot(left, left) < dot(residual, residual)) {
          next = trial;
          residual = left;
        }
      }
      if (!next) break;
      values = next;
    }
    Object.assign(solution, at(values));
  }
  for (const { lengths, first } of steps)
    if (!first)
      for (const { miss, rounding, name } of measure(lengths, solution))
        if (!(Math.abs(miss) <= rounding))
          errors.push(createGarmentError(declaration, `lengths[${name}]`, miss,
            `"${name}" misses its length by ${miss} m`));
  // Where a length is out of reach, the unknowns stopped anywhere.
  if (!errors.length)
    for (const unknown of unknowns) {
      const { id } = unknown;
      const above: number = amount(unknown.above ?? 0);
      const below: number = amount(unknown.below);
      if (!(solution[id]! > above && solution[id]! < below))
        errors.push(createGarmentError(declaration, id, solution[id],
          `the solution ${solution[id]} of "${id}" leaves its range`, undefined,
          { kind: "range", minimum: above, maximum: below, unit: "", open: "both" }));
    }
  return solution;

  /** How far each length misses at some values, and what rounding allows. */
  function measure(
    lengths: readonly Length[],
    values: Readonly<Record<string, number>>,
  ): { name: string; miss: number; rounding: number }[] {
    const drawings: Map<string, IGarmentDrawing> = new Map();
    let size: number = 0;
    let count: number = 0;
    const add = (runs: readonly IAutoMovieGarmentDeclaration.IRunName[]): number => {
      let sum: number = 0;
      for (const { piece: id, run } of runs) {
        const piece = declaration.pieces.find((one) => one.id === id)!;
        let drawing: IGarmentDrawing | undefined = drawings.get(id);
        if (!drawing) drawings.set(id, drawing = drawGarmentPiece(piece, values));
        const distances: number[] = listGarmentDistances(drawing.run(run));
        sum += distances.at(-1)!;
        size += distances.at(-1)!;
        count += distances.length;
        for (const dart of piece.darts ?? [])
          if (dart.run === run) sum -= drawing.read(dart.intake);
      }
      return sum;
    };
    return lengths.map(({ runs, equals }) => {
      size = 0;
      count = 0;
      const length: number = add(runs);
      const goal: number = typeof equals === "object"
        ? add(equals.runs) + amount(equals.plus ?? 0)
        : amount(equals);
      return {
        name: runs.map(({ piece, run }) => `${piece}.${run}`).join(" + "),
        miss: length - goal,
        // Only absorb the rounding of the added pieces.
        rounding: 8 * Number.EPSILON * (size + Math.abs(goal)) * count,
      };
    });
  }
}
