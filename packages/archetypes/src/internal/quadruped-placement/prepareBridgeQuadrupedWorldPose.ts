import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieTransform } from "@automovie/interface";

/**
 * A placement carried across a cut from one root convention to another:
 * `from` at the cut's start to `to` at its end by minimum jerk, so the root
 * and its velocity stay continuous; a pose emitted in world space displays
 * the same under either.
 * Returns: The reader of the placement the cut leaves, at this second, the
 * placement the cut reaches, at this second, and the cut's elapsed share,
 * clamped to [0, 1]: the carried placement.
 */
export function prepareBridgeQuadrupedWorldPose(): (
  from: IAutoMovieTransform,
  to: IAutoMovieTransform,
  share: number,
) => IAutoMovieTransform {
  const { share: eased }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (
    from: IAutoMovieTransform,
    to: IAutoMovieTransform,
    share: number,
  ): IAutoMovieTransform => {
    const u: number = eased(Math.min(1, Math.max(0, share)));
    return {
      translation: AutoMovieEngineVector3.prepareLerp(
        from.translation,
        to.translation,
      )(u),
      rotation: AutoMovieEngineQuaternion.prepareSlerp(
        from.rotation,
        to.rotation,
      )(u),
      scale: { ...to.scale },
    };
  };
}
