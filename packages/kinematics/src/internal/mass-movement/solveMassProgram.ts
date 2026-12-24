import { AutoMovieGeometrySparseQuadratic as Quadratic } from "@automovie/geometry";

import type { IMassProgram } from "./IMassProgram";
import type { IMassSolution } from "./IMassSolution";
import { compressMassColumns } from "./compressMassColumns";

/**
 * Solve the rows and the squares of a program, without its wishes.
 *
 * Each unknown and each row is divided by its size first, so the solver ends at the
 * same relative precision for a body of any size.
 *
 * @param linear Added to the goal, in the size of the squares for one unit of each unknown.
 */
export function solveMassProgram(
  { units, size, rows, squares }: Pick<IMassProgram, "units" | "size" | "rows" | "squares">,
  linear: readonly number[] = units.map(() => 0),
): IMassSolution {
  const count: number = units.length;
  const goal: number[] = [...linear];
  const curved: [number, number, number][] = units.map((_, unknown) => [
    unknown,
    unknown,
    0,
  ]);
  for (const { on, value, weight } of squares) {
    const scaled = on.map(([unknown, factor]): readonly [number, number] => [
      unknown,
      (factor * units[unknown]!) / size,
    ]);
    for (const [i, left] of scaled) {
      goal[i]! -= (2 * weight * left * value) / size;
      for (const [j, right] of scaled)
        if (i <= j) curved.push([i, j, 2 * weight * left * right]);
    }
  }
  const entries: [number, number, number][] = [];
  const lower: number[] = [];
  const upper: number[] = [];
  for (const [index, row] of rows.entries()) {
    for (const [unknown, factor] of row.on)
      entries.push([index, unknown, (factor * units[unknown]!) / row.unit]);
    lower.push(row.lower / row.unit);
    upper.push(row.upper / row.unit);
  }
  const hessian: Quadratic.IMatrix = compressMassColumns(count, count, curved);
  const constraints: Quadratic.IMatrix = compressMassColumns(
    rows.length,
    count,
    entries,
  );
  const result: Quadratic.IResult = Quadratic.prepare({ hessian, constraints }).solve(
    { hessian, linear: goal, constraints, lower, upper },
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
