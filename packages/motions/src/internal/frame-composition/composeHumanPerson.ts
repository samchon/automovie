import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { carryHumanHolds } from "../human-contact-windows/carryHumanHolds";
import { composeHumanSegment } from "../part-composition/composeHumanSegment";
import { overlays as carryHumanHoldsOverlays } from "../human-contact-windows/carry-human-holds/overlays";
import type { IHumanPlacedPrefix } from "./IHumanPlacedPrefix";

/**
 * Compose a person's placed actions again, in film order, after a change.
 *
 * Carries each hold as the action that took it leaves it. During placement,
 * `prefixes` keeps the last append per person; an independent append then
 * recomposes only the previous tail and the new action.
 */
export function composeHumanPerson(
  person: IAutoMovieMotionHumanSegment.IPerson,
  appended: boolean = false,
  prefixes?: Map<IAutoMovieMotionHumanSegment.IPerson, IHumanPlacedPrefix>,
): void {
  const { segments } = person;
  const length: number = segments.length;
  const tail: IAutoMovieMotionHumanSegment | undefined = segments.at(-1);
  const canTrack: boolean =
    appended &&
    person.ready === undefined &&
    person.holds.length === 0 &&
    person.overlays.length === 0 &&
    person.layers.length === 0;
  const previous: IHumanPlacedPrefix | undefined = canTrack
    ? prefixes?.get(person)
    : undefined;
  prefixes?.delete(person);
  const prefix: IHumanPlacedPrefix | undefined =
    previous !== undefined &&
    previous.segments === segments &&
    previous.length === length - 1 &&
    previous.tail === segments.at(-2)
      ? previous
      : undefined;
  const closed: boolean =
    canTrack &&
    tail !== undefined &&
    (prefix !== undefined
      ? prefix.closed && independentDisplay(tail)
      : segments.every(independentDisplay));

  // On an independent append only the previous tail gains a successor.
  const changed: number = closed && prefix !== undefined ? length - 2 : 0;
  for (let i: number = changed; i < segments.length; ++i) {
    const segment: IAutoMovieMotionHumanSegment = segments[i]!;
    segment.composed = composeHumanSegment(person, segment);
    carryHumanHoldsOverlays(person, segment);
    person.holds = carryHumanHolds(person, segment);
  }
  if (
    prefixes !== undefined &&
    canTrack &&
    tail !== undefined &&
    person.segments === segments &&
    segments.length === length &&
    segments.at(-1) === tail
  )
    prefixes.set(person, { segments, length, tail, closed });
}

/** Admit only display sources that bind no changing placement dependencies. */
function independentDisplay(segment: IAutoMovieMotionHumanSegment): boolean {
  return (
    segment.anchors === undefined &&
    segment.stops.length === 0 &&
    segment.motion.holds.length === 0 &&
    segment.motion.inputs.length === 0 &&
    segment.motion.tracks.every(
      (track): boolean =>
        track.type !== "posture" ||
        ((track.follows?.length ?? 0) === 0 &&
          track.preparePlaced === undefined &&
          track.placed === undefined &&
          track.stop === undefined),
    )
  );
}
