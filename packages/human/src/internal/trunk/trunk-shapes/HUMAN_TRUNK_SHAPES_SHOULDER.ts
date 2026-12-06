import type { IAutoMovieHumanTrunkShapes } from "@automovie/interface";

/**
 * At the shoulder point: the front and back midlines' places and the widest
 * point's as shares of stature, and the squareness, read at 0.894 of the
 * span (m1 and m2; the women's loops there are open). Fitted, flagged.
 */
export const HUMAN_TRUNK_SHAPES_SHOULDER: IAutoMovieHumanTrunkShapes.IShoulder = {
  front: 0.0359,
  back: -0.0486,
  middle: -0.0069,
  squareFront: 2,
  squareBack: 3,
};
