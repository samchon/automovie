import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { UP } from "../world-axes/UP";
import { DEGREES_PER_RADIAN } from "./DEGREES_PER_RADIAN";
import { EQUINE_LATERAL } from "./EQUINE_LATERAL";
import type { IEquineHeadReachBars } from "./IEquineHeadReachBars";
import { axisEquineHeadReach } from "./axisEquineHeadReach";
import { toBodyEquineHeadReach } from "./toBodyEquineHeadReach";
import { toModelEquineHeadReach } from "./toModelEquineHeadReach";

/**
 * The delta taking a bar from its bearing and elevation to new ones: unturn
 * its bearing, pitch in the forward plane, turn to the new bearing.
 */
export function turnEquineHeadReach(
  bars: IEquineHeadReachBars,
  rotation: IAutoMovieQuaternion,
  bearing: number,
  elevation: number,
): IAutoMovieQuaternion {
  const current: IAutoMovieVector3 = toBodyEquineHeadReach(
    bars,
    axisEquineHeadReach(rotation),
  );
  const from: number = Math.atan2(current.x, current.z);
  const rise: number = Math.atan2(current.y, Math.hypot(current.x, current.z));

  // A turn of +theta about +X lowers a forward-pointing bar's elevation by theta.
  return toModelEquineHeadReach(
    bars,
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.prepareAxisAngle(UP)(
        bearing * DEGREES_PER_RADIAN,
      ),
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.prepareAxisAngle(EQUINE_LATERAL)(
          (rise - elevation) * DEGREES_PER_RADIAN,
        ),
        AutoMovieEngineQuaternion.prepareAxisAngle(UP)(
          -from * DEGREES_PER_RADIAN,
        ),
      ),
    ),
  );
}
