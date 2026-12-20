import { prepareClampJointToSkeletonOf } from "../joint-rom/prepareClampJointToSkeletonOf";
import { AutoMovieGeometryJointRomOperations } from "../../operations/AutoMovieGeometryJointRomOperations";
import { AutoMovieGeometryKinematicsJointRotation } from "../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import type {
  IAutoMovieBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePrepareChainRigConstants,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieGeometryMotionDistalTwist } from "../../motion/chain/AutoMovieGeometryMotionDistalTwist";
import { AutoMovieGeometryMotionJointProjection } from "../../motion/chain/AutoMovieGeometryMotionJointProjection";

import { AutoMovieGeometryJointRomOperations as SharedJointRom } from "../../operations/AutoMovieGeometryJointRomOperations";
const readJointRomConstraint = SharedJointRom.readJointRomConstraint;
import type { ISolution } from "../motion-distal-twist/ISolution";
import { prepareSolveProjection } from "../motion-distal-twist/prepareSolveProjection";
import { basisOf } from "../motion-frame/basisOf";
import type { IHingedRotationModel } from "./IHingedRotationModel";

const prepareToClinicalAngle = AutoMovieGeometryJointRomOperations.prepareToClinicalAngle;

/** Bind the lower joint and distal projection to the rig before posing it. */
export function prepareHingedRotationModel(
  source: Pick<IAutoMovieFitChainToTargetProps, "chain" | "skeleton" | "jointAxes" | "restFrames">,
  prepared: IAutoMoviePrepareChainRigConstants.IFixed,
  axes: IAutoMovieJointAxes,
  rig?: Omit<IAutoMoviePrepareChainRigConstants.IRig, "span">,
): IHingedRotationModel {
  const { lower: lowerBone, effector } = source.chain;

  // The rig's records of the two bones, read off the skeleton without a rig.
  let lowerRecord: IAutoMovieBone | undefined;
  let effectorRecord: IAutoMovieBone | undefined = rig?.bone(effector);
  if (rig === undefined)
    for (const bone of source.skeleton.bones)
      if (bone.bone === lowerBone && lowerRecord === undefined)
        lowerRecord = bone;
      else if (bone.bone === effector && effectorRecord === undefined)
        effectorRecord = bone;
  const rest: IAutoMovieQuaternion = prepared.effectorBaseRotation;
  const lowerBasis: IAutoMovieJointAxes =
    rig?.basis(lowerBone, "decomposeJointRotation axes") ??
    basisOf(lowerRecord?.axes ?? axes);
  const effectorBasis: IAutoMovieJointAxes =
    rig?.basis(effector, "decomposeJointRotation axes") ??
    basisOf(effectorRecord?.axes ?? source.jointAxes?.[effector]);
  const lowerFrame: IAutoMovieRestFrame | undefined =
    source.restFrames?.[lowerBone];
  const effectorFrame: IAutoMovieRestFrame | undefined =
    source.restFrames?.[effector];
  const clampLower: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
    rig?.clamp(lowerBone) ??
    prepareClampJointToSkeletonOf(
      lowerBone,
      source.skeleton,
    );
  const clampEffector: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
    rig?.clamp(effector) ??
    prepareClampJointToSkeletonOf(
      effector,
      source.skeleton,
    );
  const project: IAutoMoviePrepareJointRotationProjection.IProjector =
    rig?.effectorProjection() ??
    AutoMovieGeometryMotionJointProjection.prepare({
      domain: {
        bone: effector,
        constraint: readJointRomConstraint(
          effector,
          effectorRecord?.constraint ?? null,
        ),
      },
      basis: effectorBasis,
      frame: effectorFrame,
      clamp: clampEffector,
    });
  const restInverse: IAutoMovieQuaternion =
    rig?.effectorRestInverse() ?? AutoMovieGeometryQuaternion.inverse(rest);
  const preparedEffector: AutoMovieGeometryMotionDistalTwist.IPrepared =
    rig?.distalTwist() ??
    AutoMovieGeometryMotionDistalTwist.prepare({
      effectorRest: rest,
      effectorBasis,
      effectorFrame,
    });

  const decomposeLower: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles =
    AutoMovieGeometryKinematicsJointRotation.prepareDecomposeJointRotation(
      lowerBasis,
      lowerFrame,
      prepared.lowerDomain,
    );
  const composeLower: AutoMovieGeometryKinematicsJointRotation.IComposer =
    rig?.composer(lowerBone, lowerFrame) ??
    AutoMovieGeometryKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      lowerBasis,
      lowerFrame,
    );
  const untwisted: number | null =
    prepareToClinicalAngle(lowerFrame?.twist)(0);
  const twist:
    | ((request: AutoMovieGeometryMotionDistalTwist.IRequest) => ISolution)
    | null =
    lowerBasis.twistPlacement === "distal"
      ? prepareSolveProjection(
          {
            lower: lowerBone,
            effector,
            lowerBasis,
            lowerFrame,
            effectorRest: rest,
            effectorRestInverse: restInverse,
            effectorBasis,
            effectorFrame,
            skeleton: source.skeleton,
            clamps: { lower: clampLower, effector: clampEffector },
            projectEffector: project,
            projectEffectorWithQuaternion: project.withQuaternion,
            composeLower,
            preparedEffector,
          },
          true,
        )
      : null;
  return {
    effectorBasis,
    effectorFrame,
    restInverse,
    clampLower,
    project,
    decomposeLower,
    composeLower,
    untwisted,
    twist,
  };
}
