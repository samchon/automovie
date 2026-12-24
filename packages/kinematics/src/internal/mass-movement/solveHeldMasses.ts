import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { HeldCones } from "./HeldCones";
import type { IHeldAnswer } from "./IHeldAnswer";
import type { IHeldModel } from "./IHeldModel";
import type { IHeldSolution } from "./IHeldSolution";
import type { IMassProgram } from "./IMassProgram";
import { loosenHeldMasses } from "./loosenHeldMasses";
import { measureHeldNeed } from "./measureHeldNeed";
import { prepareHeldCones } from "./prepareHeldCones";
import { settleHeldMasses } from "./settleHeldMasses";
import { solveHeldPasses } from "./solveHeldPasses";
import { stateHeldRows } from "./stateHeldRows";
import { tellMass } from "./tellMass";

/**
 * Find the level movement of groups whose heights are known.
 *
 * First the contacts press where they do by habit and every wish is met. If that is
 * impossible the whole contacts count, and only then the wishes yield, the weakest rank
 * first. Each time the moment about the upright line is left open at first, because without
 * it the program is convex and tells for sure whether there is a movement. It joins then,
 * around that answer. The planes that were found for some contacts bound them whatever is
 * wished, so a later search with the same contacts begins with them.
 *
 * Where there is none, the contacts reach as much farther as is needed at least, or the end is
 * missed by the least. A search that ends without either gives its last movement, with what
 * it needs of the contacts.
 */
export function solveHeldMasses(
  model: IHeldModel,
  tolerance: number,
): IHeldAnswer {
  const statics: Omit<IMassProgram, "units"> = stateHeldRows(model, tolerance);
  const habit: boolean = model.groups.some(({ level }) =>
    level.phases.some(({ contacts }) =>
      contacts.some((contact) => contact.habit),
    ),
  );
  const whole: HeldCones = prepareHeldCones(model, false);
  const ways: (readonly [cones: HeldCones, ranked: boolean])[] = [];
  if (habit) ways.push([prepareHeldCones(model, true), false]);
  ways.push([whole, false]);
  if (statics.wishes.length) ways.push([whole, true]);

  const planes: Map<HeldCones, IHeldSolution["laid"]> = new Map();
  let begun: IHeldSolution | null = null;
  let last: IHeldSolution | null = null;
  for (const [cones, ranked] of ways) {
    const known: IHeldSolution["laid"] | undefined = planes.get(cones);
    last =
      solveHeldPasses(model, statics, cones, ranked, true, known ? { values: [], laid: known } : null, tolerance);
    planes.set(cones, last.laid);
    if (last.type !== "solved") continue;
    const found: IHeldSolution = solveHeldPasses(
      model,
      statics,
      cones,
      ranked,
      false,
      last,
      tolerance,
    );
    if (found.type === "solved")
      return { values: found.values, reach: 0, findings: [] };
    begun = last;
  }
  if (!begun && last?.type === "none") {
    const loosened: IHeldAnswer | null = loosenHeldMasses(
      model,
      statics,
      whole,
      last,
      tolerance,
    );
    if (loosened) return loosened;
  }

  const settled = begun
    ? { values: begun.values, findings: [] }
    : settleHeldMasses(model, statics, tolerance);
  const reach: number = measureHeldNeed(model, whole, settled.values);
  const findings: StagedFinding[] = [...settled.findings];
  if (!begun || reach > tolerance)
    findings.push(tellMass(
      "undecided", reach, "A movement of the mass, or what is missing for one",
      `The search for a movement of ${model.groups.length} groups ended without one and without a proof that there is none. For the one that is drawn the contacts would have to reach farther by ${reach} m.`,
      "Change the times or the contacts of the phases, or give the hold more to bear.",
    ));
  return { values: settled.values, reach, findings };
}
