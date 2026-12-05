import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { IEquineHeadReachBars } from "./IEquineHeadReachBars";
import type { IEquineHeadReachTurn } from "./IEquineHeadReachTurn";
import { toBodyEquineHeadReach } from "./toBodyEquineHeadReach";
import { axisEquineHeadReach } from "./axisEquineHeadReach";
import { toModelEquineHeadReach } from "./toModelEquineHeadReach";
import { EQUINE_HEAD_REACH_DEGREES } from "./EQUINE_HEAD_REACH_DEGREES";

/**
 * Turn the neck about the vertical so the head faces a target, keeping both
 * bars' elevations.
 * Parameter bars: The current bars.
 * Parameter target: The target, model space.
 * Returns: The neck's yaw, which the head shares.
 */
export function faceEquineHeadReach(bars: IEquineHeadReachBars, target: IAutoMovieVector3): IEquineHeadReachTurn {
  const local: IAutoMovieVector3 = toBodyEquineHeadReach(
    bars,
    AutoMovieEngineVector3.subtract(target, bars.root),
  );
  const current: IAutoMovieVector3 = toBodyEquineHeadReach(bars, axisEquineHeadReach(bars.neck));
  const yaw: number =
    Math.atan2(local.x, local.z) - Math.atan2(current.x, current.z);
  const turn: IAutoMovieQuaternion = toModelEquineHeadReach(
    bars,
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      yaw * EQUINE_HEAD_REACH_DEGREES,
    ),
  );
  return { neck: turn, head: turn };
}
