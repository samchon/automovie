import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { readHumanBone } from "../../internal/body-kinematics/readHumanBone";

/*
 * Read actual joint ROM overshoot of a body's bone, whose constraint is read
 * once.
 * Parameter body: The body with unchanged skeleton.
 * Returns: The stage of a bone, whose reader of its clinical triple, degrees,
 * returns the original ROM overshoot in degrees, including its null/nonfinite
 * cases.
 */
export function prepareHumanJointRom(
  body: IAutoMovieMotionHumanBody,
): (
  bone: AutoMovieHumanoidBone,
) => (angles: readonly [number, number, number]) => number {
  return (bone: AutoMovieHumanoidBone) => {
    const constraint: ReturnType<
      typeof AutoMovieEngineKinematics.getConstraint
    > = AutoMovieEngineKinematics.getConstraint(
      bone,
      readHumanBone(body, bone)?.constraint ?? null,
    );
    const overshoot = AutoMovieEngineKinematics.prepareJointRomOvershoot(
      bone,
      constraint,
    );
    return (angles: readonly [number, number, number]): number => {
      const joint: IAutoMovieJointPose = {
        bone,
        flexion: angles[0],
        abduction: angles[1],
        twist: angles[2],
      };
      return overshoot(joint);
    };
  };
}
