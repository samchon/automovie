import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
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
  const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(frame.normal);
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    frame.forward,
    AutoMovieEngineVector3.scale(
      n,
      AutoMovieEngineVector3.dot(frame.forward, n),
    ),
  );
  if (AutoMovieEngineVector3.length(across) < 1e-9) return undefined;
  const f: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(across);
  return AutoMovieEngineMath.quaternionFromBasis(
    n,
    f,
    AutoMovieEngineVector3.cross(n, f),
  );
}

export { projected as projectHumanHandAlignment };
