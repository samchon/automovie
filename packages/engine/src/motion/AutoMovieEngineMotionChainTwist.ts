import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieChainBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import { AutoMovieEngineDefaultJointAxes } from "../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineKinematicsJointRotation } from "../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineMotionDistalTwist } from "./AutoMovieEngineMotionDistalTwist";
import type { AutoMovieEngineMotionKinematics } from "./AutoMovieEngineMotionKinematics";
import { prepareResolvePreparedChainFrames } from "./internal/prepareResolvePreparedChainFrames";
import { resolveChainEffectorBaseRotation } from "./internal/resolveChainEffectorBaseRotation";

/** A distal pose and its selected solve's completed effector projection. */
export namespace AutoMovieEngineMotionChainTwist {
  /**
   * Prepare a chain's bounded distal twist split.
   *
   * A prescribed twist is clamped without a search. A continuation keeps
   * the basin around its supplied twist. A chain with proximal twist
   * returns the original pose.
   *
   * The twist preserves effector position when the lower-to-effector offset
   * is parallel to the lower twist axis.
   *
   * @param props The unchanged chain, skeleton, clinical frames and topology.
   * @param axes Merged clinical axes with skeleton declarations taking precedence.
   * @param prepared Matching geometry with fixed root, ancestors and intermediate joints.
   * @param rig Optional shared clamps, basis and projector for the same source.
   * @returns A reader of the fitted pose, requested model-frame orientation and optional seed.
   */
  export function prepareSplit(
    props: ISource,
    axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
    prepared?: IAutoMoviePreparedChainPlant,
    rig?: AutoMovieEngineMotionKinematics.IHingedChainFitRig,
  ): (
    pose: IAutoMoviePose,
    rotation: IAutoMovieQuaternion,
    near?: IAutoMovieFitChainToTargetProps["near"],
  ) => IAutoMoviePose {
    const split: ISplit = prepareSplitPose(props, axes, prepared, rig, false);
    return (
      pose: IAutoMoviePose,
      rotation: IAutoMovieQuaternion,
      near?: IAutoMovieFitChainToTargetProps["near"],
    ): IAutoMoviePose => split(pose, rotation, near).pose;
  }

  /** What every split of one chain shares. */
  export type ISource = Pick<
    IAutoMovieFitChainToTargetProps,
    "skeleton" | "chain" | "restFrames" | "topology"
  >;

  /** The ordinary split result plus one optional completed same-solve reading. */
  export interface IResult {
    /** The actual pose, with the ordinary entry's identity/array ownership. */
    pose: IAutoMoviePose;

    /** Present for a distal solve; non-distal inputs have no completed query. */
    projection: AutoMovieEngineMotionDistalTwist.IProjection | undefined;
  }

  /**
   * Prepare the split with the winning effector projection.
   *
   * A prescribed or non-distal split supplies only a pose. A consumer may
   * reuse the projection when its recomputed local demand matches all four
   * components and it uses the same projector.
   */
  export function prepareWithProjection(
    props: ISource,
    axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
    prepared?: IAutoMoviePreparedChainPlant,
    rig?: AutoMovieEngineMotionKinematics.IHingedChainFitRig,
  ): (
    pose: IAutoMoviePose,
    rotation: IAutoMovieQuaternion,
    near?: IAutoMovieFitChainToTargetProps["near"],
  ) => IResult {
    return prepareSplitPose(props, axes, prepared, rig, true);
  }
}

/*
 * Read one fitted pose with the requested orientation and optional seed.
 */
type ISplit = (
  pose: IAutoMoviePose,
  rotation: IAutoMovieQuaternion,
  near?: IAutoMovieFitChainToTargetProps["near"],
) => AutoMovieEngineMotionChainTwist.IResult;

/*
 * The distal solve of one chain, for its fixed effector frame.
 */
type ISolve = (
  request: AutoMovieEngineMotionDistalTwist.IRequest,
) => ISolution;

/*
 * The mid joint, and in paired mode its completed effector projection.
 */
interface ISolution {
  joint: IAutoMovieJointPose;
  projection: AutoMovieEngineMotionDistalTwist.IProjection | undefined;
}

/*
 * A fitted pose's chain records: every record but the mid bone's, the mid bone's
 * first and last, and the effector's last.
 */
interface IRecords {
  others: IAutoMovieJointPose[];
  first: IAutoMovieJointPose | undefined;
  lower: IAutoMovieJointPose | undefined;
  effector: IAutoMovieJointPose | undefined;
}

/*
 * Prepare the reading of a fitted pose's chain records.
 */
function prepareRecords(
  chain: IAutoMovieFitChainToTargetProps["chain"],
): (pose: IAutoMoviePose) => IRecords {
  const {
    lower: lowerBone,
    effector: effectorBone,
  }: IAutoMovieFitChainToTargetProps["chain"] = chain;
  return (pose: IAutoMoviePose): IRecords => {
    const others: IAutoMovieJointPose[] = [];
    let first: IAutoMovieJointPose | undefined;
    let lower: IAutoMovieJointPose | undefined;
    let effector: IAutoMovieJointPose | undefined;
    for (const joint of pose.joints) {
      if (joint.bone === lowerBone) {
        if (first === undefined) first = joint;
        lower = joint;
        continue;
      }
      if (joint.bone === effectorBone) effector = joint;
      others.push(joint);
    }
    return { others, first, lower, effector };
  };
}

/*
 * Same distal law for pose-only callers and the immediate orientation consumer.
 */
function prepareSplitPose(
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
    AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
      chain.lower,
      skeleton,
    );
  const lowerBasis: IAutoMovieJointAxes =
    rig?.basis(chain.lower, "splitDistalTwist axes") ??
    AutoMovieEngineKinematics.normalizeJointAxes(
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
    AutoMovieEngineKinematics.normalizeJointAxes(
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
        AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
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

/** Prepare the same candidate law for both result shapes. */
function prepareSolve(
  body: AutoMovieEngineMotionDistalTwist.IBody,
  paired: boolean,
): ISolve {
  if (paired)
    return AutoMovieEngineMotionDistalTwist.prepareWithProjection(body);
  const solve: (
    request: AutoMovieEngineMotionDistalTwist.IRequest,
  ) => IAutoMovieJointPose = AutoMovieEngineMotionDistalTwist.prepareSolve(
    body,
  );
  return (request: AutoMovieEngineMotionDistalTwist.IRequest): ISolution => ({
    joint: solve(request),
    projection: undefined,
  });
}

/*
 * The placed mid bone and a live effector base when the chain is unprepared.
 */
interface IPlaced {
  world: IAutoMovieChainBone;
  effectorBaseRotation?: IAutoMovieQuaternion;
}

/*
 * The mid bone of a prepared chain, whose solve is prepared with it.
 */
function preparePreparedPlaced(
  props: AutoMovieEngineMotionChainTwist.ISource,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  prepared: IAutoMoviePreparedChainPlant,
  rig: AutoMovieEngineMotionKinematics.IHingedChainFitRig | undefined,
): (pose: IAutoMoviePose) => IPlaced {
  const frames: prepareResolvePreparedChainFrames.IFramesReader =
    prepareResolvePreparedChainFrames({
      prepared,
      jointAxes: axes,
      restFrames: props.restFrames,
      ...(rig === undefined ? {} : { rig }),
    });
  return (pose: IAutoMoviePose): IPlaced => ({
    world: frames.lower(pose.joints),
  });
}

/*
 * Read the mid bone and effector base of a standalone pose.
 *
 * [Ozz LocalToModelJob::Run](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/local_to_model_job.cc#L61)
 * composes placed parent and local transforms in this order.
 */
function preparePlaced(
  props: AutoMovieEngineMotionChainTwist.ISource,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
): (pose: IAutoMoviePose) => IPlaced {
  const { chain, skeleton }: AutoMovieEngineMotionChainTwist.ISource = props;
  const topology: IAutoMovieSkeletonTopology =
    props.topology ?? AutoMovieEngineKinematics.indexSkeletonTopology(skeleton);
  const demand: AutoMovieHumanoidBone[] = topology.reachableBones.filter(
    (bone: AutoMovieHumanoidBone): boolean =>
      bone === chain.lower || bone === chain.effector,
  );
  const lowerIndex: number = demand.indexOf(chain.lower);
  const effectorIndex: number = demand.indexOf(chain.effector);
  const resolve: (pose: IAutoMoviePose) => readonly IAutoMovieResolvedBone[] =
    AutoMovieEngineKinematics.prepareResolvePose(
      skeleton,
      axes,
      props.restFrames,
      topology,
      demand,
    );
  const baseRotation: (
    pose: IAutoMoviePose,
    lower: IAutoMovieChainBone,
    end: IAutoMovieChainBone,
  ) => IAutoMovieQuaternion = resolveChainEffectorBaseRotation.prepareResolveChainEffectorBaseRotation(
    {
      ...props,
      topology,
      jointAxes: axes,
    },
  );
  return (pose: IAutoMoviePose): IPlaced => {
    const resolved: readonly IAutoMovieResolvedBone[] = resolve(pose);
    const lower: IAutoMovieResolvedBone = resolved[lowerIndex]!;
    const effector: IAutoMovieResolvedBone | undefined = resolved[effectorIndex];
    return {
      world: lower,
      ...(effector === undefined
        ? {}
        : { effectorBaseRotation: baseRotation(pose, lower, effector) }),
    };
  };
}
