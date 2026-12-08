import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * A hand's eye bone, by the side.
 */
export const EYE: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieEngineBoneIndex.leftEye,
  right: AutoMovieEngineBoneIndex.rightEye,
};
