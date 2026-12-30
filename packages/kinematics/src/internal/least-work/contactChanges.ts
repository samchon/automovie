import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IContactMotion } from "../mass-movement/IContactMotion";
import type { IMovingContact as IContact } from "../mass-movement/IMovingContact";
import { sameInput } from "../span-recalling/sameInput";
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
    if (!sameInput(settledOf(known), settledOf(contact))) return null;
    const old: readonly (IAutoMovieStagedCurve | null)[] = curvesOf(known);
    for (const [place, curve] of curvesOf(contact).entries())
      changed.push(...curveChanges(old[place]!, curve, interval));
  }
  return changed;
}

/** What a contact states once for all of the phase, and which of its curves it has. */
function settledOf(
  { at, moves, patches, load, slides = [], passes }: IContact,
): unknown {
  return {
    at,
    // The same fitted samples can transport a contact differently between keys.
    transport: (moves as IContactMotion | null)?.transport,
    patches: patches && {
      sites: patches.sites,
      transport: patches.motions.map((motion) => motion && {
        interval: motion.interval,
        law: (motion as IContactMotion).transport,
      }),
      tolerance: patches.tolerance,
      pinned: patches.pinned,
      separatedAtAnchor: patches.separatedAtAnchor,
      placement: patches.placement,
    },
    moves: !patches && moves && {
      body: moves.body, holder: moves.holder, interval: moves.interval,
      still: moves.still, count: moves.coordinates.length,
    },
    load: load === undefined,
    slides: slides.map(({ interval, friction }) => ({ interval, friction })),
    passes: passes === undefined,
  };
}

/** Its curves, in the same order for two contacts that state the same beside them. */
function curvesOf(
  { moves, patches, load, slides = [], passes }: IContact,
): readonly (IAutoMovieStagedCurve | null)[] {
  return [
    // placeContactAt reads the two displacements instead of the single
    // bearer when it must clip the intersection at the requested second.
    ...(patches
      ? patches.motions.flatMap((one) => [one?.place ?? null, one?.attitude ?? null])
      : [moves?.place ?? null, moves?.attitude ?? null, ...(moves?.coordinates ?? [])]),
    load ?? null,
    ...slides.map(({ against }): IAutoMovieStagedCurve => against),
    passes?.along ?? null,
    passes?.least ?? null,
    passes?.most ?? null,
  ];
}
