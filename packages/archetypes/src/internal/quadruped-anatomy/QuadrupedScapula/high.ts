import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IRange } from "../QuadrupedLimb";

import type { IJoint } from "./IJoint";
import { RANGE } from "./RANGE";
import { leg } from "./leg";
import { clamp } from "./clamp";
import { turn } from "./turn";
import { glenoid } from "./glenoid";

/**
 * The highest root translation at which the shoulder joint, on its arc within
 * range, still reaches the ankle goal.
 * Parameter joint: The blade at rest.
 * Parameter goal: The limb's ankle goal, model space.
 * Parameter reach: The limb's radial reach.
 * Parameter range: The joint's range of motion, degrees, half of it either way;
 * the scapula's when absent, a pelvis's for a hip (`QuadrupedPelvis`).
 * Returns: The bound, metres; negative infinity when no turn reaches.
 */
export function high(
  joint: IJoint,
  goal: IAutoMovieVector3,
  reach: IRange,
  range: number = RANGE,
): number {
  const across: number = goal.x - joint.glenoid.x;
  if (Math.abs(across) > reach.maximum) return -Infinity;
  const planar: number = leg(reach.maximum, across);
  const radius: number = Math.hypot(
    joint.glenoid.y - joint.pivot.y,
    joint.glenoid.z - joint.pivot.z,
  );
  const along: number = goal.z - joint.pivot.z;
  const span: number = planar + radius;
  if (Math.abs(along) > span) return -Infinity;
  const lift: number = goal.y - joint.pivot.y + leg(span, along);
  const angle: number = clamp(
    turn(joint, { y: goal.y - joint.pivot.y - lift, z: along }),
    range,
  );
  const moved: IAutoMovieVector3 = glenoid(joint, angle);
  const dz: number = goal.z - moved.z;
  if (Math.abs(dz) > planar) return -Infinity;
  return goal.y - moved.y + leg(planar, dz);
}
