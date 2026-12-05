import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

/**
 * A part on the action's surface (`support.IParams.on`), on its own side, in
 * from the edge by an inset in forearm-and-hand lengths
 * (`IAutoMovieMotionHumanSupport.IContact.inset`).
 * Parameter part: The part that bears.
 * Parameter inset: The inset from the edge, in forearm-and-hand lengths; 0 when
 * absent.
 * Returns: The contact.
 */
export function humanSupportContactsOn(
  part: IAutoMovieMotionHumanSupport.Part,
  inset: number = 0,
): IAutoMovieMotionHumanSupport.IContact {
  return {
    part,
    kind: "bear",
    target: "on",
    ...(inset === 0 ? {} : { inset }),
  };
}
