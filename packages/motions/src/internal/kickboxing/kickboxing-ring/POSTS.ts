import type { IAutoMovieMotionHumanKickboxingRing } from "@automovie/interface";

/**
 * The posts' tops by corner (`AutoMovieArchetypeRing.create`'s `corner1` to `corner4`, counted
 * round from `+X +Z`).
 */
export const POSTS: Readonly<
  Record<IAutoMovieMotionHumanKickboxingRing.Corner, string>
> = {
  blue: "corner1",
  neutralB: "corner2",
  red: "corner3",
  neutralA: "corner4",
};
