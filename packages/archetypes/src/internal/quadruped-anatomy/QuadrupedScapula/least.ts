import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IRange } from "../QuadrupedLimb";

import type { IJoint } from "./IJoint";
import { RANGE } from "./RANGE";
import { leg } from "./leg";
import type { IPlanar } from "./IPlanar";
import { turn } from "./turn";
import { clamp } from "./clamp";

/**
 * The least turn within range bringing the shoulder joint within reach of the
 * ankle goal at a root translation.
 * Parameter joint: The blade at rest.
 * Parameter goal: The limb's ankle goal, model space.
 * Parameter reach: The limb's radial reach.
 * Parameter height: The chosen root translation, metres.
 * Parameter margin: The coordinate roundoff budget, metres: a turned joint is
 * aimed this far inside the reach so the exact limb solve admits it.
 * Parameter range: The joint's range of motion, degrees, half of it either way;
 * the scapula's when absent.
 * Returns: The turn, radians; zero when the rest joint already reaches.
 */
export function least(
  joint: IJoint,
  goal: IAutoMovieVector3,
  reach: IRange,
  height: number,
  margin: number,
  range: number = RANGE,
): number {
  const planar: number = leg(reach.maximum, goal.x - joint.glenoid.x);
  const y: number = goal.y - joint.glenoid.y - height;
  const z: number = goal.z - joint.glenoid.z;
  if (Math.hypot(y, z) <= planar) return 0;
  const radius: number = Math.hypot(
    joint.glenoid.y - joint.pivot.y,
    joint.glenoid.z - joint.pivot.z,
  );
  const toward: IPlanar = {
    y: goal.y - joint.pivot.y - height,
    z: goal.z - joint.pivot.z,
  };
  const distance: number = Math.hypot(toward.y, toward.z);
  const cosine: number =
    (radius * radius + distance * distance - (planar - margin) ** 2) /
    (2 * radius * distance);
  const window: number = Math.acos(Math.max(-1, Math.min(1, cosine)));
  const centre: number = turn(joint, toward);
  return clamp(
    Math.max(centre - window, Math.min(centre + window, 0)),
    range,
  );
}
