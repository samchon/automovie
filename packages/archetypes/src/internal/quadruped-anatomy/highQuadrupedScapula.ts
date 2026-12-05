import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IQuadrupedLimbRange } from "./IQuadrupedLimbRange";

import type { IQuadrupedScapulaJoint } from "./IQuadrupedScapulaJoint";
import { QUADRUPED_SCAPULA_RANGE } from "./QUADRUPED_SCAPULA_RANGE";
import { legQuadrupedScapula } from "./legQuadrupedScapula";
import { clampQuadrupedScapula } from "./clampQuadrupedScapula";
import { turnQuadrupedScapula } from "./turnQuadrupedScapula";
import { glenoidQuadrupedScapula } from "./glenoidQuadrupedScapula";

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
export function highQuadrupedScapula(
  joint: IQuadrupedScapulaJoint,
  goal: IAutoMovieVector3,
  reach: IQuadrupedLimbRange,
  range: number = QUADRUPED_SCAPULA_RANGE,
): number {
  const across: number = goal.x - joint.glenoid.x;
  if (Math.abs(across) > reach.maximum) return -Infinity;
  const planar: number = legQuadrupedScapula(reach.maximum, across);
  const radius: number = Math.hypot(
    joint.glenoid.y - joint.pivot.y,
    joint.glenoid.z - joint.pivot.z,
  );
  const along: number = goal.z - joint.pivot.z;
  const span: number = planar + radius;
  if (Math.abs(along) > span) return -Infinity;
  const lift: number = goal.y - joint.pivot.y + legQuadrupedScapula(span, along);
  const angle: number = clampQuadrupedScapula(
    turnQuadrupedScapula(joint, { y: goal.y - joint.pivot.y - lift, z: along }),
    range,
  );
  const moved: IAutoMovieVector3 = glenoidQuadrupedScapula(joint, angle);
  const dz: number = goal.z - moved.z;
  if (Math.abs(dz) > planar) return -Infinity;
  return goal.y - moved.y + legQuadrupedScapula(planar, dz);
}
