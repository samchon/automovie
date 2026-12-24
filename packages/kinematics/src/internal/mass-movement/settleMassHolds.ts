import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { tellMass } from "./tellMass";

/** Rounding of a second that comes from a few sums. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Keep the holds between two groups that move, each over the time in which both have a phase.
 *
 * @param moves Whether each group of the call moves.
 */
export function settleMassHolds(
  groups: readonly AutoMovieKinematicsMassMovement.IGroup[],
  holds: readonly AutoMovieKinematicsMassMovement.IHold[],
  moves: readonly boolean[],
  findings: StagedFinding[],
): readonly AutoMovieKinematicsMassMovement.IHold[] {
  return holds.flatMap((
    hold,
  ): readonly AutoMovieKinematicsMassMovement.IHold[] => {
    const { relation, a, b, interval: { start, end } } = hold;
    if (!moves[a] || !moves[b] || a === b || end <= start) {
      findings.push(tellMass("reference", relation, "A hold with a length between two different groups that move", `Relation ${relation} holds group ${a} and group ${b} from ${start} to ${end} s, and the call has ${groups.length} groups. It is left out.`, "Name two groups of the call and an interval with a length."));
      return [];
    }
    const lives = [a, b].map((group) => { const { phases } = groups[group]!; return [phases[0]!.interval.start, phases[phases.length - 1]!.interval.end] as const; });
    const [from, to]: readonly [number, number] = [Math.max(start, ...lives.map((
      [one],
    ) => one)), Math.min(end, ...lives.map((
      [, one],
    ) => one))];
    const near: number = ROUNDING * Math.max(1, Math.abs(start), Math.abs(end));
    // Where both begin or end together the hold does no more, however far it is stated.
    const alone: boolean = lives.some(([begins, ends]) => Math.max(start, begins) < from - near || Math.min(end, ends) > to + near);
    if (alone)
      findings.push(tellMass("range", relation, "A hold that acts on both groups at every second of it", `Relation ${relation} holds group ${a} and group ${b} from ${start} to ${end} s, and in a part of that time only one of them has a phase. ${to > from ? `It acts from ${from} to ${to} s.` : "It is left out."}`, "Give both groups phases over the whole hold, or shorten the hold."));
    return to > from ? [alone ? { ...hold, interval: { start: from, end: to } } : hold] : [];
  });
}
