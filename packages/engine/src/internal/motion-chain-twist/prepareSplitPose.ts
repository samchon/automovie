import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieEngineDefaultJointAxes } from "../../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import type { AutoMovieEngineMotionChainTwist } from "../../motion/AutoMovieEngineMotionChainTwist";
import { AutoMovieEngineMotionDistalTwist } from "../../motion/AutoMovieEngineMotionDistalTwist";
import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";
import { prepareClampJointToSkeletonOf } from "../joint-rom/prepareClampJointToSkeletonOf";
import { normalizeClinicalJointAxes } from "../kinematics/joint-axes/normalizeClinicalJointAxes";
import type { IPlaced } from "./IPlaced";
import type { IRecords } from "./IRecords";
import type { ISolution } from "./ISolution";
import type { ISolve } from "./ISolve";
import type { ISplit } from "./ISplit";
import { preparePlaced } from "./preparePlaced";
import { preparePreparedPlaced } from "./preparePreparedPlaced";
import { prepareRecords } from "./prepareRecords";
import { prepareSolve } from "./prepareSolve";

/**
 * Same distal law for pose-only callers and the immediate orientation consumer.
 */
export function prepareSplitPose(
  props: AutoMovieEngineMotionChainTwist.ISource,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  prepared: IAutoMoviePreparedChainPlant | undefined,
  rig: AutoMovieEngineMotionKinematics.IHingedChainFitRig | undefined,
  paired: boolean,
): ISplit {
  const { chain, skeleton }: AutoMovieEngineMotionChainTwist.ISource = props;
  const lowerAxes: IAutoMovieJointAxes | undefined = axes[chain.lower];
  if (lowerAxes?.twistPlacement !== "distal")
    return (pose: IAutoMoviePose): AutoMovieEngineMotionChainTwist.IResult => ({
      pose,
      projection: undefined,
    });

  const records: (pose: IAutoMoviePose) => IRecords = prepareRecords(chain);
  const clamp: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
    rig?.clamp(chain.lower) ??
    prepareClampJointToSkeletonOf(
      chain.lower,
      skeleton,
    );
  const lowerBasis: IAutoMovieJointAxes =
    rig?.basis(chain.lower, "splitDistalTwist axes") ??
    normalizeClinicalJointAxes(
      lowerAxes,
      "splitDistalTwist axes",
    );
  const lowerFrame: IAutoMovieRestFrame | undefined =
    props.restFrames?.[chain.lower];
  const composeLower: AutoMovieEngineKinematicsJointRotation.IComposer =
    rig?.composer(chain.lower, lowerFrame) ??
    AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      lowerBasis,
      lowerFrame,
    );
  const effectorBasis: IAutoMovieJointAxes =
    rig?.basis(chain.effector, "splitDistalTwist axes") ??
    normalizeClinicalJointAxes(
      axes[chain.effector] ?? AutoMovieEngineDefaultJointAxes,
      "splitDistalTwist axes",
    );
  const effectorBone: IAutoMovieBone | undefined =
    prepared !== undefined
      ? undefined
      : rig === undefined
        ? skeleton.bones.find(
            (bone: IAutoMovieBone): boolean => bone.bone === chain.effector,
          )
        : rig.bone(chain.effector);
  const effectorRest: IAutoMovieQuaternion =
    prepared?.effectorBaseRotation ??
    effectorBone?.rest.rotation ??
    AutoMovieEngineQuaternion.identity();
  const project: IAutoMoviePrepareJointRotationProjection.IProjector | undefined =
    rig?.effectorProjection();
  const body: AutoMovieEngineMotionDistalTwist.IBody = {
    lower: chain.lower,
    effector: chain.effector,
    lowerBasis,
    lowerFrame,
    effectorRest,
    effectorBasis,
    effectorFrame: props.restFrames?.[chain.effector],
    skeleton,
    composeLower,
    clamps: {
      lower: clamp,
      effector:
        rig?.clamp(chain.effector) ??
        prepareClampJointToSkeletonOf(
          chain.effector,
          skeleton,
        ),
    },
    ...(project === undefined
      ? {}
      : {
          projectEffector: project,
          projectEffectorWithQuaternion: project.withQuaternion,
        }),
    ...(rig === undefined || prepared === undefined
      ? {}
      : {
          effectorRestInverse: rig.effectorRestInverse(),
          preparedEffector: rig.distalTwist(),
        }),
  };
  const solve: ISolve = prepareSolve(body, paired);
  const placed: (pose: IAutoMoviePose) => IPlaced =
    prepared === undefined
      ? preparePlaced(props, axes)
      : preparePreparedPlaced(props, axes, prepared, rig);
  const restLower: IAutoMovieJointPose = {
    bone: chain.lower,
    flexion: null,
    abduction: null,
    twist: null,
  };
  const restEffector: IAutoMovieJointPose = {
    bone: chain.effector,
    flexion: null,
    abduction: null,
    twist: null,
  };
  const sourceHeld: IAutoMovieJointPose | undefined =
    prepared === undefined ? undefined : rig?.held();
  return (
    pose: IAutoMoviePose,
    rotation: IAutoMovieQuaternion,
    near?: IAutoMovieFitChainToTargetProps["near"],
  ): AutoMovieEngineMotionChainTwist.IResult => {
    const { others, first, lower, effector }: IRecords = records(pose);
    // A prescribed twist is the caller's curve at this instant: placed and
    // clamped, never solved, so a sample between keys runs no search.
    if (near?.prescribed === true && near.twist !== undefined)
      return {
        pose: {
          ...pose,
          joints: [
            ...others,
            clamp({
              bone: chain.lower,
              flexion: first?.flexion ?? null,
              abduction: first?.abduction ?? null,
              twist: near.twist,
            }),
          ],
        },
        projection: undefined,
      };
    const { world, effectorBaseRotation }: IPlaced = placed(pose);
    const current: IAutoMovieJointPose = lower ?? restLower;
    const held: IAutoMovieJointPose = effector ?? restEffector;
    const articulated: IAutoMovieQuaternion = composeLower(current);
    const { joint, projection }: ISolution = solve({
      joint: current,
      effector: held,
      above: AutoMovieEngineQuaternion.multiply(
        world.worldRotation,
        AutoMovieEngineQuaternion.inverse(articulated),
      ),
      rotation,
      readArticulated: (): IAutoMovieQuaternion => articulated,
      ...(effectorBaseRotation === undefined ? {} : { effectorBaseRotation }),
      ...(rig !== undefined && held === sourceHeld
        ? {
            readHeldRotation: (): IAutoMovieQuaternion => rig.heldRotation(),
            readHeldInverse: (): IAutoMovieQuaternion =>
              rig.heldRotationInverse(),
          }
        : {}),
      // A fit continued from a nearby pose's seed continues its twist.
      ...(near?.twist === undefined ? {} : { reference: near.twist }),
    });
    return {
      pose: { ...pose, joints: [...others, joint] },
      projection,
    };
  };
}
