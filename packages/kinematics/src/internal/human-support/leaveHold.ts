import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryUnitStepOperations as Ease,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { whenEased } from "../human-gait/whenEased";
import { FOOT_BEARING } from "./FOOT_BEARING";

/**
 * Take a hand or a foot from its hold to where the posture has it.
 *
 * It rises first and goes level and turns once it is clear of the support.
 *
 * @param share The share of the time, 0 in the hold and 1 in the posture.
 */
export function leaveHold(
  held: IAutoMovieRigidTransform, posed: IAutoMovieRigidTransform, share: number,
): IAutoMovieRigidTransform {
  const rise: number = posed.position.y - held.position.y;
  const wait: number = rise > FOOT_BEARING ? whenEased(FOOT_BEARING / rise) : 0;
  const move: number = Ease.smootherstep(Math.max(0, (share - wait) / (1 - wait)));
  return {
    position: { ...V.prepareLerp(held.position, posed.position)(move), y: held.position.y + rise * Ease.smoothstep(share) },
    rotation: Q.prepareSlerp(held.rotation, posed.rotation)(move),
  };
}
