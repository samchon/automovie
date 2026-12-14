import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { overlays as carryHumanHoldsOverlays } from "../human-contact-windows/carry-human-holds/overlays";
import { carryHumanHolds } from "../human-contact-windows/carryHumanHolds";
import { composeHumanSegment } from "../part-composition/composeHumanSegment";
import type { IHumanPlacedPrefix } from "./IHumanPlacedPrefix";
import { composeHumanPersonIndependentDisplay as independentDisplay } from "./composeHumanPersonIndependentDisplay";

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
  tailReady: boolean = false,
): void {
  const { segments } = person;
  const length: number = segments.length;
  const tail: IAutoMovieMotionHumanSegment | undefined = segments.at(-1);
  const canTrack: boolean =
    appended &&
    person.ready === undefined &&
    person.holds.length === 0 &&
    person.overlays.length === 0 &&
    person.layers.every(({ part }): boolean => part.inputs.length === 0);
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

  // On an independent append only the previous tail gains a successor; when
  // the new tail was already staged with its transition, skip recomposing it.
  const changed: number = closed && prefix !== undefined ? length - 2 : 0;
  const stopAt: number = tailReady && closed ? length - 1 : segments.length;
  for (let i: number = changed; i < stopAt; ++i) {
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
