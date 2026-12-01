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
 * Parameter from: The instant the hand comes to bear.
 * Parameter to: The instant it leaves.
 * Returns: One window when the phrase states a contact, none otherwise.
 */
export function humanArmPhraseBearing(
  props: Pick<IAutoMovieMotionHumanArmPhrase.IPhrase, "clock" | "side" | "contact">,
  from: string,
  to: string,
): IAutoMovieMotionHumanContactWindow[] {
  return props.contact === undefined
    ? []
    : [
        {
          part: `${props.side}Hand`,
          kind: props.contact.kind,
          from: props.clock.at(from) / props.clock.duration,
          to: props.clock.at(to) / props.clock.duration,
          support: props.contact.support,
        },
      ];
}
