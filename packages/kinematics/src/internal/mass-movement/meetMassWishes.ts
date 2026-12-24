import type { IMassProgram } from "./IMassProgram";
import type { IMassSolution } from "./IMassSolution";
import { fixMassUnknown } from "./fixMassUnknown";
import { solveMassProgram } from "./solveMassProgram";

/** Solve a program that meets every wish. */
export function meetMassWishes(program: IMassProgram): IMassSolution {
  return solveMassProgram({
    ...program,
    rows: [...program.rows, ...program.wishes.map(({ unknown, value }) => fixMassUnknown(program, unknown, value))],
  });
}
