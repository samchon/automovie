import { AutoMovieGeometrySparseQuadratic as Quadratic } from "@automovie/geometry";

import type { IMassProgram } from "./IMassProgram";
import type { IMassSolution } from "./IMassSolution";
import { compressMassColumns } from "./compressMassColumns";

/**
 * Solve the rows of a program.
 *
 * Each unknown and each row is divided by its size first, so the solver ends at the
 * same relative precision for a body of any size.
 *
 * @param linear What is made least, for one unit of each unknown.
 */
export function solveMassProgram(
  { units, rows }: IMassProgram,
  linear: readonly number[],
): IMassSolution {
  const count: number = units.length;
  const entries: [number, number, number][] = [];
  const lower: number[] = [];
  const upper: number[] = [];
  for (const [index, row] of rows.entries()) {
    for (const [unknown, factor] of row.on)
      entries.push([index, unknown, (factor * units[unknown]!) / row.unit]);
    lower.push(row.lower / row.unit);
    upper.push(row.upper / row.unit);
  }
  const hessian: Quadratic.IMatrix = compressMassColumns(
    count,
    count,
    units.map((_, unknown) => [unknown, unknown, 0]),
  );
  const constraints: Quadratic.IMatrix = compressMassColumns(
    rows.length,
    count,
    entries,
  );
  const result: Quadratic.IResult = Quadratic.prepare({ hessian, constraints }).solve(
    { hessian, linear, constraints, lower, upper },
  );
  if (result.success)
    return { type: "solved", values: result.value.x.map((
    value,
    unknown,
  ) => value * units[unknown]!) };
  return {
    type: result.errors.some(
      ({ quadraticStatus }) => quadraticStatus === "infeasible",
    )
      ? "none"
      : "stalled",
    values: [],
  };
}
