import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanLegPhrase,
} from "@automovie/interface";

/*
 * Leg phrases: one foot leaving and rejoining its stance on one clock, a lift,
 * a tap, a swing and a pivot, each built on the leg's own movement
 * (`placeHumanLeg`) and its swing path
 * (`humanLegArc`).
 */

/*
 * The contact window of a foot between two instants.
 * Parameter props: The phrase.
 * Parameter from: The instant the foot comes to bear.
 * Parameter to: The instant it leaves.
 * Returns: One window when the phrase states a contact, none otherwise.
 */
export function humanLegPhraseBearing(
  props: Pick<IAutoMovieMotionHumanLegPhrase.IPhrase, "clock" | "side" | "contact">,
  from: string,
  to: string,
): IAutoMovieMotionHumanContactWindow[] {
  return props.contact === undefined
    ? []
    : [
        {
          part: `${props.side}Foot`,
          kind: props.contact.kind,
          from: props.clock.at(from) / props.clock.duration,
          to: props.clock.at(to) / props.clock.duration,
          support: props.contact.support,
        },
      ];
}
