import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * Prepare the translation between two trunk motions under the target rotation.
 * Parameter from: The motion at share 0.
 * Parameter to: The motion at share 1.
 * Returns: The motion at the current blend share.
 */
export function prepareBlendEquineStanceSupport(
  from: AutoMovieArchetypeFrame.IMotion,
  to: AutoMovieArchetypeFrame.IMotion,
): (share: number) => AutoMovieArchetypeFrame.IMotion {
  const translation: (share: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from.translation, to.translation);
  return (share: number): AutoMovieArchetypeFrame.IMotion => ({
    rotation: to.rotation,
    translation: translation(share),
  });
}
