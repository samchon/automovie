import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedLimbRange } from "./IQuadrupedLimbRange";
import type { IQuadrupedScapulaJoint } from "./IQuadrupedScapulaJoint";
import type { IQuadrupedScapulaPlanar } from "./IQuadrupedScapulaPlanar";
import { QUADRUPED_SCAPULA_RANGE } from "./QUADRUPED_SCAPULA_RANGE";
import { clampQuadrupedScapula } from "./clampQuadrupedScapula";
import { legQuadrupedScapula } from "./legQuadrupedScapula";
import { turnQuadrupedScapula } from "./turnQuadrupedScapula";

/**
 * The least turn within range bringing the shoulder joint within reach of the
 * ankle goal at a root translation.
 * @param joint The blade at rest.
 * @param goal The limb's ankle goal, model space.
 * @param reach The limb's radial reach.
 * @param height The chosen root translation, metres.
 * @param margin The coordinate roundoff budget, metres: a turned joint is
 * aimed this far inside the reach so the exact limb solve admits it.
 * @param range The joint's range of motion, degrees, half of it either way;
 * the scapula's when absent.
 * @returns The turn, radians; zero when the rest joint already reaches.
 */
export function leastQuadrupedScapula(
  joint: IQuadrupedScapulaJoint,
  goal: IAutoMovieVector3,
  reach: IQuadrupedLimbRange,
  height: number,
  margin: number,
  range: number = QUADRUPED_SCAPULA_RANGE,
): number {
  const planar: number = legQuadrupedScapula(
    reach.maximum,
    goal.x - joint.glenoid.x,
  );
  const y: number = goal.y - joint.glenoid.y - height;
  const z: number = goal.z - joint.glenoid.z;
  if (Math.hypot(y, z) <= planar) return 0;
  const radius: number = Math.hypot(
    joint.glenoid.y - joint.pivot.y,
    joint.glenoid.z - joint.pivot.z,
  );
  const toward: IQuadrupedScapulaPlanar = {
    y: goal.y - joint.pivot.y - height,
    z: goal.z - joint.pivot.z,
  };
  const distance: number = Math.hypot(toward.y, toward.z);
  const cosine: number =
    (radius * radius + distance * distance - (planar - margin) ** 2) /
    (2 * radius * distance);
  const window: number = Math.acos(Math.max(-1, Math.min(1, cosine)));
  const centre: number = turnQuadrupedScapula(joint, toward);
  return clampQuadrupedScapula(
    Math.max(centre - window, Math.min(centre + window, 0)),
    range,
  );
}
