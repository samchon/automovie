import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DEGREES_PER_RADIAN } from "./DEGREES_PER_RADIAN";
import type { IEquineHeadReachBars } from "./IEquineHeadReachBars";
import type { IEquineHeadReachTurn } from "./IEquineHeadReachTurn";
import { axisEquineHeadReach } from "./axisEquineHeadReach";
import { toBodyEquineHeadReach } from "./toBodyEquineHeadReach";
import { toModelEquineHeadReach } from "./toModelEquineHeadReach";

/**
 * Turn the neck about the vertical so the head faces a target, keeping both
 * bars' elevations.
 * @param bars The current bars.
 * @param target The target, model space.
 * @returns The neck's yaw, which the head shares.
 */
export function faceEquineHeadReach(bars: IEquineHeadReachBars, target: IAutoMovieVector3): IEquineHeadReachTurn {
  const local: IAutoMovieVector3 = toBodyEquineHeadReach(
    bars,
    AutoMovieEngineVector3.subtract(target, bars.root),
  );
  const current: IAutoMovieVector3 = toBodyEquineHeadReach(
    bars,
    axisEquineHeadReach(bars.neck),
  );
  const yaw: number =
    Math.atan2(local.x, local.z) - Math.atan2(current.x, current.z);
  const turn: IAutoMovieQuaternion = toModelEquineHeadReach(
    bars,
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      yaw * DEGREES_PER_RADIAN,
    ),
  );
  return { neck: turn, head: turn };
}
