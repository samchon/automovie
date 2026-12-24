import type { IMassProgram } from "./IMassProgram";
import type { IMassSolution } from "./IMassSolution";
import { solveMassProgram } from "./solveMassProgram";

/** Solve a program that meets every wish. */
export function meetMassWishes(program: IMassProgram): IMassSolution {
  return solveMassProgram({
    ...program,
    rows: [
      ...program.rows,
      ...program.wishes.map(({ on, value, slack, unit }) => ({ on, lower: value - slack, upper: value + slack, unit })),
    ],
  });
}
