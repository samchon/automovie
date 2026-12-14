import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * A hand's eye bone, by the side.
 */
export const EYE: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieCoreBoneIndex.leftEye,
  right: AutoMovieCoreBoneIndex.rightEye,
};
