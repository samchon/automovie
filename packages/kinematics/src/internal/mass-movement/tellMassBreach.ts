import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { ILevelGroup } from "./ILevelGroup";
import type { IMassBreach } from "./IMassBreach";
import type { IMassRow } from "./IMassRow";
import type { IMassSize } from "./IMassSize";
import type { IMassSpan } from "./IMassSpan";
import { tellMass } from "./tellMass";

type States = NonNullable<IMassRow["states"]>;

const TEXTS: Readonly<Record<States, readonly [expected: string, reason: string, fix: string]>> = {
  region: [
    "A path whose whole load presses inside the contacts",
    "The contacts would have to reach farther by",
    "Give the phases more time, place the contacts nearer to the way, or move what is asked of the mass.",
  ],
  height: [
    "A height within the reach of the chains",
    "The height passes its bounds by",
    "Give the phases more time, or ask for a lower flight or a height within reach.",
  ],
  load: [
    "A load that the contacts can bear",
    "The contacts would have to give more force, or pull, by",
    "Give the phases more time, or state a greater limit.",
  ],
  end: [
    "A path that reaches the state at the end",
    "The mass misses the place at the end by",
    "Change the length of the flight, the state at its begin or the place at the end.",
  ],
  speed: [
    "A path that reaches the state at the end",
    "The mass misses the speed at the end by",
    "Change the length of the flight, the state at its begin or the speed at the end.",
  ],
};

/**
 * Tell by how much a movement passes what bounds it, and where.
 *
 * @param tolerance Distance that counts as none, metres. A speed and an acceleration count by the
 *   way that they make in the time constant of the mass.
 * @returns Nothing where it passes it by no more than that. Otherwise a finding whose `segments` name
 *   the phase among those that were asked, where that is known.
 */
export function tellMassBreach(
  { phases }: Pick<ILevelGroup, "phases">,
  spans: readonly IMassSpan[],
  kind: States,
  { excess, pieces }: IMassBreach,
  { time }: IMassSize,
  tolerance: number,
): readonly StagedFinding[] {
  if (
    excess <=
    tolerance / (kind === "speed" ? time : kind === "load" ? time * time : 1)
  )
    return [];
  const [expected, reason, fix] = TEXTS[kind];
  const [first] = pieces.map(
    (piece) => phases[Math.min(spans[piece]?.phase ?? 0, phases.length - 1)]!,
  );
  const size: number = kind === "load"
    ? excess * (first?.source.mass ?? 1)
    : excess;
  const { interval, phase } = first?.source ?? { interval: null, phase: null };
  const where: string = interval
    ? ` in phase ${phase}, from ${interval.start} to ${interval.end} s${first!.contacts.length ? `, on relation ${first!.contacts.map(({ relation }) => relation).join(", ")}` : ""}`
    : "";
  const told: StagedFinding = tellMass(
    "missed",
    size,
    expected,
    `${reason} ${size} ${kind === "load" ? "N" : kind === "speed" ? "m/s" : "m"}${where}.`,
    fix,
  );
  return [first ? { ...told, segments: ["phases", first.index] } : told];
}
