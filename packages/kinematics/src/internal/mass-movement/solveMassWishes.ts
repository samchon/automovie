import type { IMassProgram } from "./IMassProgram";
import type { IMassSolution } from "./IMassSolution";
import { meetMassWishes } from "./meetMassWishes";
import { rankMassWishes } from "./rankMassWishes";

/** Solve a program with all its wishes, and where that is impossible with what their ranks leave of them. */
export function solveMassWishes(program: IMassProgram): IMassSolution {
  const met: IMassSolution = meetMassWishes(program);
  return met.type === "solved" || !program.wishes.length
    ? met
    : rankMassWishes(program);
}
