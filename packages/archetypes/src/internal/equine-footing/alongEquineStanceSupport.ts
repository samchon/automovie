import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { headingEquineStanceSupport } from "./headingEquineStanceSupport";

/**
 * A vector authored in the horse's own frame (X to its left, Y up, Z forward)
 * carried into the base model's space by a trunk's heading.
 * Parameter motion: The trunk's motion.
 * Parameter vector: The vector in the horse's frame.
 * Returns: The vector in the base model's space.
 */
export function alongEquineStanceSupport(
  motion: AutoMovieArchetypeFrame.IMotion,
  vector: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(headingEquineStanceSupport(motion), vector);
}
