import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ILevelGroup } from "./ILevelGroup";
import type { IMassBreach } from "./IMassBreach";
import type { IMassProgram } from "./IMassProgram";
import type { IMassRow } from "./IMassRow";
import type { IMassSpan } from "./IMassSpan";
import { MASS_MOVEMENT } from "./MASS_MOVEMENT";
import { measureMassBreach } from "./measureMassBreach";
import { refuseMass } from "./refuseMass";

type States = NonNullable<IMassRow["states"]>;

const TEXTS: Readonly<Record<States, readonly [expected: string, reason: string, fix: string]>> = {
  region: ["A path whose whole load presses inside the contacts", "The contacts would have to reach farther by", "Give the phases more time, place the contacts nearer to the way, or move what is asked of the mass."],
  height: ["A height within the reach of the chains", "The height would have to pass its bounds by", "Give the phases more time, or ask for a lower flight or a height within reach."],
  load: ["A load that the contacts can bear", "The contacts would have to give more force, or pull, by", "Give the phases more time, or state a greater limit."],
  end: ["A path that reaches the state at the end", "The mass misses the place at the end by", "Change the length of the flight, the state at its begin or the place at the end."],
  speed: ["A path that reaches the state at the end", "The mass misses the speed at the end by", "Change the length of the flight, the state at its begin or the speed at the end."],
};

/**
 * Tell by how much a movement is impossible, and where.
 *
 * What bounds it is relaxed in turn until the rest can hold. The first kind that is
 * enough is what is missing.
 */
export function refuseMassBreach(
  { phases }: Pick<ILevelGroup, "phases">,
  spans: readonly IMassSpan[],
  program: IMassProgram,
  kinds: readonly States[],
): Extract<IAutoMovieStagingResult<never>, { success: false }> {
  for (const kind of kinds) {
    const breach: IMassBreach | undefined = measureMassBreach(program, kind, kind === "end" ? "speed" : undefined);
    if (!breach) continue;
    const [expected, reason, fix] = TEXTS[kind];
    const [first] = breach.pieces.map((piece) => phases[Math.min(spans[piece]?.phase ?? 0, phases.length - 1)]!);
    const excess: number = kind === "load" ? breach.excess * (first?.source.mass ?? 1) : breach.excess;
    const { interval, phase } = first?.source ?? { interval: null, phase: null };
    const where: string = interval
      ? ` in phase ${phase}, from ${interval.start} to ${interval.end} s${first!.contacts.length ? `, on relation ${first!.contacts.map(({ relation }) => relation).join(", ")}` : ""}` : "";
    return refuseMass(MASS_MOVEMENT, "missed", excess, expected, `${reason} ${excess} ${kind === "load" ? "N" : kind === "speed" ? "m/s" : "m"}${where}.`, fix);
  }
  return refuseMass(MASS_MOVEMENT, "undecided", null, "A movement of the mass, or what is missing for one", "The search ended without a movement and without a proof that there is none.", "Change the times or the contacts of the phases.");
}
