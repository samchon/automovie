import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
} from "@automovie/interface";

import type { IAngles } from "./IAngles";

/**
 * A joint's angles flexed by a share of the flexion its range leaves.
 */
export function prepareFlexed(
  bone: AutoMovieHumanoidBone,
  angles: IAngles = [0, 0, 0],
): (share: number) => IAngles {
  const [flexion, abduction, twist] = angles;
  const constraint: IAutoMovieJointConstraint | null =
    AutoMovieEngineKinematics.getConstraint(bone, null);
  const most: number = constraint?.flexion?.max ?? flexion;
  const room: number = Math.max(0, most - flexion);
  return (share: number): IAngles => [flexion + share * room, abduction, twist];
}
