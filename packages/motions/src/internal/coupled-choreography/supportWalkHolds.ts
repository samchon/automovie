import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanMeeting,
} from "@automovie/interface";

/** The same wrist and back contacts for timing and playback. */
export function supportWalkHolds(
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanMeeting.ILinkHold[] {
  const near: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const far: IAutoMovieMotionHumanMeeting.ILinkHold = {
    effector: { type: "hand", side, surface: "grip" },
    on: { type: "site", site: side === "left" ? "wristLeft" : "wristRight" },
    kind: "grip",
  };
  // The near arm about the waist: its palm on the helped person's back on this
  // helper's own side, so the two helpers' arms meet behind it uncrossed.
  const close: IAutoMovieMotionHumanMeeting.ILinkHold = {
    effector: { type: "hand", side: near },
    on: { type: "site", site: side === "left" ? "kidneyLeft" : "kidneyRight" },
    kind: "bear",
  };
  return [far, close];
}
