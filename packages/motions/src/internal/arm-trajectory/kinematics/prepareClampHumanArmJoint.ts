import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanArmGeometry,
} from "@automovie/interface";

/**
 * A joint's clinical triple clamped to the skeleton's range, the angles
 * forward kinematics reads (`readHumanArmJointRotation`).
 * Parameter setup: The arm.
 * Parameter bone: The joint's bone.
 * Returns: The reader of the clamped triple, at its flexion, abduction and
 * twist, degrees.
 */
export function prepareClampHumanArmJoint(
  setup: Pick<IAutoMovieMotionHumanArmGeometry.ISetup, "clamp">,
  bone: AutoMovieHumanoidBone,
): (of: readonly [number, number, number]) => [number, number, number] {
  return (
    of: readonly [number, number, number],
  ): [number, number, number] => {
    const joint: IAutoMovieJointPose = setup.clamp({
      bone,
      flexion: of[0],
      abduction: of[1],
      twist: of[2],
    });
    return [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
  };
}
