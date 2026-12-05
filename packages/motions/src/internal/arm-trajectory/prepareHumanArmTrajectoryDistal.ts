import {
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineKinematicsJointRotation,
  AutoMovieEngineMotionDistalTwist,
  AutoMovieEngineMotionJointProjection,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { readHumanBone } from "../../internal/body-kinematics/readHumanBone";

/**
 * Project the desired world hand rotation across native forearm pronation and
 * wrist axes.
 * Parameter setup: The arm.
 * Returns: The reader, at the upper arm's and the hand's world rotations and the
 * trial arm's coordinates, of the trial arm with its forearm's twist and its
 * wrist's clinical coordinates.
 */
export function prepareHumanArmTrajectoryDistal(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
): (
  upper: IAutoMovieQuaternion,
  hand: IAutoMovieQuaternion,
  c: readonly number[],
) => number[] {
  const fixed: IHumanArmDistal = prepareHumanArmDistal(setup);
  const { lower: lowerBone, hand: handBone }: IAutoMovieMotionHumanArmGeometry.ISetup["bones"] =
    setup.bones;
  const lowerFrame: IAutoMovieRestFrame | undefined =
    AutoMovieEngineHumanoidRestFrame[lowerBone];
  const effectorFrame: IAutoMovieRestFrame | undefined =
    AutoMovieEngineHumanoidRestFrame[handBone];
  // A null clinical axis contributes the rest rotation in
  // AutoMovieEngineKinematicsJointRotation.jointToQuaternionOnBasis. The arm chart stores clinical degrees,
  // so its representation of that same rotation is the frame neutral.
  const pronation: number = lowerFrame?.twist?.neutral ?? 0;
  const flexion: number = effectorFrame?.flexion?.neutral ?? 0;
  const abduction: number = effectorFrame?.abduction?.neutral ?? 0;
  const twist: number = effectorFrame?.twist?.neutral ?? 0;
  const solve: ReturnType<
    typeof AutoMovieEngineMotionDistalTwist.prepareWithProjection
  > = AutoMovieEngineMotionDistalTwist.prepareWithProjection({
    lower: lowerBone,
    effector: handBone,
    lowerBasis: fixed.lowerBasis,
    lowerFrame,
    effectorRest: setup.rest.hand.rotation,
    effectorRestInverse: fixed.effectorRestInverse,
    effectorBasis: fixed.effectorBasis,
    effectorFrame,
    skeleton: setup.body.skeleton,
    clamps: fixed.clamps,
    projectEffector: fixed.project,
    projectEffectorWithQuaternion: fixed.project.withQuaternion,
    composeLower: fixed.composeLower,
    preparedEffector: fixed.effector,
  });
  return (
    upper: IAutoMovieQuaternion,
    hand: IAutoMovieQuaternion,
    c: readonly number[],
  ): number[] => {
    // Pronation belongs to the forearm. Assigning all the axial turn
    // to the wrist would reject even the first small approach step.
    const split: ReturnType<typeof solve> = solve({
      joint: {
        bone: lowerBone,
        flexion: c[3]!,
        abduction: c[4]!,
        twist: c[5]!,
      },
      effector: {
        bone: handBone,
        flexion: c[6]!,
        abduction: c[7]!,
        twist: c[8]!,
      },
      above: AutoMovieEngineQuaternion.multiply(
        upper,
        setup.rest.lower.rotation,
      ),
      rotation: hand,
    });
    const { joint }: typeof split.projection = split.projection;
    return [
      c[0]!,
      c[1]!,
      c[2]!,
      c[3]!,
      c[4]!,
      split.joint.twist ?? pronation,
      joint.flexion ?? flexion,
      joint.abduction ?? abduction,
      joint.twist ?? twist,
    ];
  };
}

/**
 * What every distal solve of one arm setup reads unchanged: the two bases, the
 * joints' clamps, the hand's projector and its fixed rest readings, and the
 * forearm's composer. Each is what the solve would otherwise prepare afresh on
 * each call from the same setup (`AutoMovieEngineMotionDistalTwist.IBody`),
 * so sharing them across a contact circle's candidates changes no reading.
 */
interface IHumanArmDistal {
  /**
   * The forearm's admitted basis.
   */
  lowerBasis: IAutoMovieJointAxes;

  /**
   * The hand's admitted basis.
   */
  effectorBasis: IAutoMovieJointAxes;

  /**
   * The inverse of the hand's rest rotation.
   */
  effectorRestInverse: IAutoMovieQuaternion;

  /**
   * The forearm's and the hand's clamps on the body's skeleton.
   */
  clamps: NonNullable<AutoMovieEngineMotionDistalTwist.IBody["clamps"]>;

  /**
   * The hand's projection onto its range.
   */
  project: IAutoMoviePrepareJointRotationProjection.IProjector;

  /**
   * The forearm's composition on its basis.
   */
  composeLower: ReturnType<
    typeof AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis
  >;

  /**
   * The hand's fixed rest readings.
   */
  effector: AutoMovieEngineMotionDistalTwist.IPrepared;
}

/**
 * The setup's fixed readings, as the solve prepares them when none is given.
 */
function prepareHumanArmDistal(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
): IHumanArmDistal {
  const lowerBasis: IAutoMovieJointAxes = setup.basis(
    setup.bones.lower,
    "contact transport forearm",
  );
  const effectorBasis: IAutoMovieJointAxes = setup.basis(
    setup.bones.hand,
    "contact transport wrist",
  );
  const skeleton: IAutoMovieMotionHumanArmGeometry.ISetup["body"]["skeleton"] =
    setup.body.skeleton;
  const effectorClamp: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
    AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
      setup.bones.hand,
      skeleton,
    );
  const fixed: IHumanArmDistal = {
    lowerBasis,
    effectorBasis,
    effectorRestInverse: AutoMovieEngineQuaternion.inverse(
      setup.rest.hand.rotation,
    ),
    clamps: {
      lower: AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
        setup.bones.lower,
        skeleton,
      ),
      effector: effectorClamp,
    },
    project: AutoMovieEngineMotionJointProjection.prepare({
      domain: {
        bone: setup.bones.hand,
        constraint: AutoMovieEngineKinematics.getConstraint(
          setup.bones.hand,
          readHumanBone(setup.body, setup.bones.hand)?.constraint ?? null,
        ),
      },
      basis: effectorBasis,
      frame: AutoMovieEngineHumanoidRestFrame[setup.bones.hand],
      clamp: effectorClamp,
    }),
    composeLower:
      AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
        lowerBasis,
        AutoMovieEngineHumanoidRestFrame[setup.bones.lower],
      ),
    effector: AutoMovieEngineMotionDistalTwist.prepare({
      effectorRest: setup.rest.hand.rotation,
      effectorBasis,
      effectorFrame: AutoMovieEngineHumanoidRestFrame[setup.bones.hand],
    }),
  };
  return fixed;
}
