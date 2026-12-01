import type {
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

/*
 * The arm's phrases on a clock's standard instants: a visit, a stroke, a strike
 * and an oscillation of the hand, the contact window a phrase bears, and the
 * swing of an arm that hangs.
 *
 * The members are `AutoMovieMotionHumanArm`'s, which names them.
 */

/*
 * The contact window of a hand between two instants.
 * Parameter props: The phrase.
 * Parameter start: The instant the hand comes to bear.
 * Parameter end: The instant it leaves.
 * Returns: One window when the phrase states a contact, none otherwise.
 */
export function humanArmPhraseBearing(
  props: Pick<IAutoMovieMotionHumanArmPhrase.IPhrase, "clock" | "side" | "contact">,
  start: string,
  end: string,
): IAutoMovieMotionHumanContactWindow[] {
  return props.contact === undefined
    ? []
    : [
        {
          part: `${props.side}Hand`,
          kind: props.contact.kind,
          from: props.clock.at(start) / props.clock.duration,
          to: props.clock.at(end) / props.clock.duration,
          support: props.contact.support,
        },
      ];
}
