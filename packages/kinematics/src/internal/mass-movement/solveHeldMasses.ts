import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { HeldCones } from "./HeldCones";
import type { IHeldModel } from "./IHeldModel";
import type { IHeldSolution } from "./IHeldSolution";
import type { IMassProgram } from "./IMassProgram";
import type { IMassSpan } from "./IMassSpan";
import { MASS_MOVEMENT } from "./MASS_MOVEMENT";
import { prepareHeldCones } from "./prepareHeldCones";
import { refuseMass } from "./refuseMass";
import { refuseMassBreach } from "./refuseMassBreach";
import { solveHeldPasses } from "./solveHeldPasses";
import { stateHeldRows } from "./stateHeldRows";

/**
 * Find the level movement of groups whose heights are known.
 *
 * First the contacts press where they do by habit and every wish is met. If that is
 * impossible the whole contacts count, and only then the wishes yield, the weakest rank
 * first. Each time the moment about the upright line is left open at first, because without
 * it the program is convex and tells for sure whether there is a movement. It joins then,
 * around that answer.
 */
export function solveHeldMasses(model: IHeldModel, tolerance: number): IAutoMovieStagingResult<readonly number[]> {
  const { groups } = model;
  const statics: Omit<IMassProgram, "units"> = stateHeldRows(model, tolerance);
  const habit: boolean = groups.some(({ level }) => level.phases.some(({ contacts }) => contacts.some((contact) => contact.habit)));
  const whole: HeldCones = prepareHeldCones(model, false);
  const ways: (readonly [cones: HeldCones, ranked: boolean])[] = [];
  if (habit) ways.push([prepareHeldCones(model, true), false]);
  ways.push([whole, false]);
  if (statics.wishes.length) ways.push([whole, true]);

  let proven: IHeldSolution | null = null;
  for (const [cones, ranked] of ways) {
    const open: IHeldSolution = solveHeldPasses(model, statics, cones, ranked, true, null, tolerance);
    proven = open.type === "none" ? open : null;
    if (open.type !== "solved") continue;
    const found: IHeldSolution = solveHeldPasses(model, statics, cones, ranked, false, open, tolerance);
    if (found.type === "solved") return { success: true, value: found.values };
  }

  const bends: boolean = groups.some(({ level }) => level.phases.some(({ resists }) => resists));
  if (!proven || bends)
    return refuseMass(MASS_MOVEMENT, "undecided", null, "A movement of the mass, or what is missing for one", `The search for a movement of ${groups.length} groups ended without one and without a proof that there is none.`, "Change the times or the contacts of the phases, or give the hold more to bear.");
  const phases = groups.flatMap(({ level }) => level.phases);
  const spans: readonly IMassSpan[] = groups.flatMap(({ pieces }, group) => {
    const first: number = groups.slice(0, group).reduce((sum, { level }) => sum + level.phases.length, 0);
    return pieces.map((piece) => ({ ...piece, phase: first + piece.phase }));
  });
  return refuseMassBreach({ phases }, spans, proven.program, ["region", "end"]);
}
