import type {
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadMotion } from "../keyframes/motion-sampling/prepareReadMotion";
import { ZERO } from "../vectors/vector3/ZERO";
import { prepareLerp } from "../vectors/vector3/prepareLerp";

/**
 * Bind just the root translation used by velocity windows. As in
 * prepareLerpTransform, a missing endpoint contributes the identity and a
 * pair of missing roots stays absent. The caller already folded the clock.
 */
export function prepareRootTranslation(
  motion: IAutoMovieMotion,
): (t: number) => IAutoMovieVector3 | null {
  return prepareReadMotion<IAutoMovieVector3 | null>(
    { ...motion, loop: "none" },
    (key: IAutoMovieKeyframe): IAutoMovieVector3 | null =>
      key.pose.root?.translation ?? null,
    (lo: IAutoMovieKeyframe, hi: IAutoMovieKeyframe) => {
      const from: IAutoMovieVector3 | undefined = lo.pose.root?.translation;
      const to: IAutoMovieVector3 | undefined = hi.pose.root?.translation;
      return from === undefined && to === undefined
        ? (): null => null
        : prepareLerp(from ?? ZERO, to ?? ZERO);
    },
  );
}
