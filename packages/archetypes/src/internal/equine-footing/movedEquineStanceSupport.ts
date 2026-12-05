import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * A trunk motion followed by a translation.
 * Parameter motion: The motion.
 * Parameter shift: The translation, metres.
 * Returns: The shifted motion.
 */
export function movedEquineStanceSupport(
  motion: AutoMovieArchetypeFrame.IMotion,
  shift: IAutoMovieVector3,
): AutoMovieArchetypeFrame.IMotion {
  return {
    rotation: motion.rotation,
    translation: AutoMovieEngineVector3.add(motion.translation, shift),
  };
}
