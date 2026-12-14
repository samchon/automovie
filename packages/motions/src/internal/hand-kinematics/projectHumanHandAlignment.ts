import { AutoMovieCoreMath, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanHandAxis } from "./HumanHandAxis";

/**
 * The projected normal/forward basis; undefined where they are parallel.
 */
function projected(
  frame: Pick<IAutoMovieMotionHumanHand.IFrame, HumanHandAxis>,
): IAutoMovieQuaternion | undefined {
  const n: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(frame.normal);
  const across: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    frame.forward,
    AutoMovieCoreVector3.scale(
      n,
      AutoMovieCoreVector3.dot(frame.forward, n),
    ),
  );
  if (AutoMovieCoreVector3.length(across) < 1e-9) return undefined;
  const f: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(across);
  return AutoMovieCoreMath.quaternionFromBasis(
    n,
    f,
    AutoMovieCoreVector3.cross(n, f),
  );
}

export { projected as projectHumanHandAlignment };
