import type { IAutoMovieMotionInterval, IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { sameContent } from "../frame-reading/sameContent";
import { curveChanges } from "./curveChanges";

/**
 * List the seconds in which bodies are borne otherwise than before.
 *
 * @param interval Seconds of the phase in which the contacts bear.
 * @returns `null` where the contacts differ in more than the course of their curves.
 */
export function contactChanges(
  before: readonly IContact[],
  now: readonly IContact[],
  interval: IAutoMovieMotionInterval,
): readonly IAutoMovieMotionInterval[] | null {
  if (before.length !== now.length) return null;
  const changed: IAutoMovieMotionInterval[] = [];
  for (const [index, contact] of now.entries()) {
    const known: IContact = before[index]!;
    if (known === contact) continue;
    if (!sameContent(settledOf(known), settledOf(contact))) return null;
    const old: readonly (IAutoMovieStagedCurve | null)[] = curvesOf(known);
    for (const [place, curve] of curvesOf(contact).entries())
      changed.push(...curveChanges(old[place]!, curve, interval));
  }
  return changed;
}

type IContact = AutoMovieKinematicsMassMovement.IContact;

/** What a contact states once for all of the phase, and which of its curves it has. */
function settledOf({ at, moves, load, slides = [], passes }: IContact): unknown {
  return {
    at,
    moves: moves && { body: moves.body, holder: moves.holder, interval: moves.interval, still: moves.still },
    load: load === undefined,
    slides: slides.map(({ interval, friction }) => ({ interval, friction })),
    passes: passes === undefined,
  };
}

/** Its curves, in the same order for two contacts that state the same beside them. */
function curvesOf({ moves, load, slides = [], passes }: IContact): readonly (IAutoMovieStagedCurve | null)[] {
  return [
    moves?.place ?? null, moves?.attitude ?? null, ...(moves?.coordinates ?? []), load ?? null,
    ...slides.map(({ against }): IAutoMovieStagedCurve => against),
    passes?.along ?? null, passes?.least ?? null, passes?.most ?? null,
  ];
}
