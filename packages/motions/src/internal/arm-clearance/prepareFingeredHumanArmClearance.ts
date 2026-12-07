import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
} from "@automovie/interface";

import { HUMAN_ARM_CLEARANCE_DIGITS } from "./HUMAN_ARM_CLEARANCE_DIGITS";

/**
 * A pose with one hand's fingers written at given angles, so an arm's room
 * reads the fingers it is shown with: the ones the hand holds at that
 * instant, or those it held where the arm was read.
 * Parameter side: The hand.
 * Returns: The reader of the pose, every other joint as it was, at a pose and
 * clinical triples by bone; the other hand's and every other bone's are
 * ignored.
 */
export function prepareFingeredHumanArmClearance(
  side: AutoMovieHumanSide,
): (
  pose: IAutoMoviePose,
  fingers: Readonly<
    Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>>
  >,
) => IAutoMoviePose {
  // The side's digit bones, named once.
  const mine: Partial<Record<AutoMovieHumanoidBone, true>> = {};
  for (const bone of Object.keys(
    AutoMovieEngineBoneIndex,
  ) as AutoMovieHumanoidBone[])
    if (bone.startsWith(side) && HUMAN_ARM_CLEARANCE_DIGITS.test(bone)) mine[bone] = true;
  return (
    pose: IAutoMoviePose,
    fingers: Readonly<
      Partial<
        Record<AutoMovieHumanoidBone, readonly [number, number, number]>
      >
    >,
  ): IAutoMoviePose => ({
    ...pose,
    joints: pose.joints.map(
      (joint: IAutoMovieJointPose): IAutoMovieJointPose => {
        const angles: readonly [number, number, number] | undefined =
          mine[joint.bone] === true ? fingers[joint.bone] : undefined;
        return angles === undefined
          ? joint
          : {
              ...joint,
              flexion: angles[0],
              abduction: angles[1],
              twist: angles[2],
            };
      },
    ),
  });
}
