import {
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematicsJointRotation,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IHumanClinicalAngles } from "../../internal/body-kinematics/IHumanClinicalAngles";
import { prepareSolveHumanArmShoulder } from "./prepareSolveHumanArmShoulder";

/**
 * An arm's clinical triples at coordinates.
 * Parameter setup: The arm.
 * Returns: The reader of the triples, at the coordinates and the shoulder's
 * rotation at them (`prepareSolveHumanArmShoulder`) when the caller already holds it;
 * computed when absent.
 */
export function prepareDecodeHumanArm(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
): (
  c: readonly number[],
  turned?: IAutoMovieQuaternion,
) => IAutoMovieMotionHumanArmClearance.IArm {
  const decompose: ReturnType<
    typeof AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation
  > =
    AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
      setup.basis(setup.bones.upper, "decomposeJointRotation axes"),
      AutoMovieEngineHumanoidRestFrame[setup.bones.upper],
      {
        bone: setup.bones.upper,
        constraint:
          setup.constraint.upper.swingTwist !== undefined &&
          setup.constraint.upper.swingTwist !== null
            ? setup.constraint.upper
            : { ...setup.constraint.upper, swingTwist: null },
      },
    );
  const shoulder: ReturnType<typeof prepareSolveHumanArmShoulder> =
    prepareSolveHumanArmShoulder(setup);
  return (
    c: readonly number[],
    turned: IAutoMovieQuaternion = shoulder(c),
  ): IAutoMovieMotionHumanArmClearance.IArm => {
    const read: IHumanClinicalAngles = decompose(turned);
    return {
      upper: [read.flexion, read.abduction, read.twist],
      lower: [c[3]!, c[4]!, c[5]!],
      hand: [c[6]!, c[7]!, c[8]!],
    };
  };
}
