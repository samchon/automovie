import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieChainBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePose,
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
import { prepareResolveChainEffectorBaseRotation } from "./internal/resolveChainEffectorBaseRotation";
import { prepareResolvePreparedChainFrames } from "./internal/resolvePreparedChainFrames";
import { AutoMovieEngineMotionDistalTwist } from "./AutoMovieEngineMotionDistalTwist";
import type { AutoMovieEngineMotionKinematics } from "./AutoMovieEngineMotionKinematics";

/** A distal pose and its selected solve's completed effector projection. */
export namespace AutoMovieEngineMotionChainTwist {
  /**
   * Give a distally twisting mid bone its bounded twist share before orienting
   * the effector. The existing solveDistalTwist candidate law starts from the
   * current articulation, clamps the mid joint and ranks the effector rotation
   * its shared projector will actually show. It is not a global solve over both
   * joints. Bones without distal twist return unchanged.
   *
   * A prescribed seed (`near.prescribed`) that carries a twist places the mid
   * bone at that twist, clamped to its range, with no solve: the caller has
   * read the twist from its prepared curve at this instant, as it read the
   * swivel, and the effector's own range then takes the rest of the requested
   * rotation. A fit continued from a seed that carries a twist continues it
   * (`solveDistalTwist`'s `reference`), and a fit with no seed solves the
   * twist from its own inputs.
   *
   * The fixed effector frame includes intermediate rests and articulations.
   * Twisting leaves the effector point unchanged when the lower-to-effector
   * offset is parallel to the lower twist axis, as on the canonical limb rig; an
   * arbitrary offset does not satisfy that point-preservation premise.
   *
   * @param props The chain, rig and clinical tables every request shares.
   * @param axes Merged actual clinical axes.
   * @param prepared Matching preparation with unchanged root, non-chain pose and
   *   clinical mappings.
   * @param rig Optional rig of the same unchanged source workspace, sharing
   *   basis, clamps, projector and prepared fixed inverse without sharing target
   *   results.
   * @returns The reader of the fitted pose, the requested model-frame effector
   *   rotation and the seed the fit continues: the pose with the mid bone's
   *   twist set within the actual rig's limits.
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
   * Prepare the original split retaining its winning effector projection for
   * immediate orientation under the same unchanged rig/frame/rotation inputs.
   * The consumer must recompute its actual local demand and compare all four
   * components exactly; a mismatch runs the ordinary final projection.
   *
   * Pose-only and paired entries share all FK, current lower/held reads,
   * candidates, ROM clamps and ties. Only the selected query's completed
   * effector joint/raw quaternion/local target survive beside the pose. This
   * constant reading can omit one final projector query after the exact match;
   * no speedup is measured. The immediate consumer releases it and no target
   * history, solver workspace, handles or tasks survive.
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
 * One pose's split: the fitted pose, the requested rotation and the seed the
 * fit continues.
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
  return (pose: IAutoMoviePose): IRecords => {
    const others: IAutoMovieJointPose[] = [];
    let first: IAutoMovieJointPose | undefined;
    let lower: IAutoMovieJointPose | undefined;
    let effector: IAutoMovieJointPose | undefined;
    for (const joint of pose.joints) {
      if (joint.bone === chain.lower) {
        if (first === undefined) first = joint;
        lower = joint;
        continue;
      }
      if (joint.bone === chain.effector) effector = joint;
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
  // The skeleton's own effector, for a chain the source pose does not reach.
  const effectorBone: IAutoMovieBone | undefined =
    rig === undefined
      ? skeleton.bones.find(
          (bone: IAutoMovieBone): boolean => bone.bone === chain.effector,
        )
      : rig.bone(chain.effector);
  const effectorRest: IAutoMovieQuaternion =
    effectorBone?.rest.rotation ?? AutoMovieEngineQuaternion.identity();
  const effectorClamp:
    | ((joint: IAutoMovieJointPose) => IAutoMovieJointPose)
    | undefined = rig?.clamp(chain.effector);
  function prepareSolve(
    rest: IAutoMovieQuaternion,
    restInverse: IAutoMovieQuaternion,
  ): ISolve {
    const body: AutoMovieEngineMotionDistalTwist.IBody = {
      lower: chain.lower,
      effector: chain.effector,
      lowerBasis,
      lowerFrame,
      effectorRest: rest,
      effectorRestInverse: restInverse,
      effectorBasis,
      effectorFrame: props.restFrames?.[chain.effector],
      skeleton,
      composeLower,
      ...(rig === undefined
        ? {}
        : {
            clamps: {
              lower: clamp,
              effector: effectorClamp!,
            },
            projectEffector: rig.effectorProjection(),
            projectEffectorWithQuaternion:
              rig.effectorProjection().withQuaternion,
            ...(prepared === undefined
              ? {}
              : { preparedEffector: rig.distalTwist() }),
          }),
    };
    if (paired)
      return AutoMovieEngineMotionDistalTwist.prepareWithProjection(body);
    const solve: (
      request: AutoMovieEngineMotionDistalTwist.IRequest,
    ) => IAutoMovieJointPose =
      AutoMovieEngineMotionDistalTwist.prepareSolve(body);
    return (
      request: AutoMovieEngineMotionDistalTwist.IRequest,
    ): ISolution => ({ joint: solve(request), projection: undefined });
  }
  // A prepared chain fixes the effector's frame, so its solve is prepared here;
  // a chain without one reads that frame, and the mid bone's, from each pose.
  const placed: (pose: IAutoMoviePose) => IPlaced =
    prepared === undefined
      ? preparePlaced(props, axes, effectorRest, prepareSolve)
      : preparePreparedPlaced(
          props,
          axes,
          prepared,
          rig,
          prepareSolve(
            prepared.effectorBaseRotation,
            rig?.effectorRestInverse() ??
              AutoMovieEngineQuaternion.inverse(prepared.effectorBaseRotation),
          ),
        );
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
    const { world, solve }: IPlaced = placed(pose);
    const current: IAutoMovieJointPose = lower ?? {
      bone: chain.lower,
      flexion: null,
      abduction: null,
      twist: null,
    };
    const held: IAutoMovieJointPose = effector ?? {
      bone: chain.effector,
      flexion: null,
      abduction: null,
      twist: null,
    };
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
      ...(rig !== undefined && prepared !== undefined && held === rig.held()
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

/*
 * A pose's mid bone in the world and the solve on its effector's frame.
 */
interface IPlaced {
  world: IAutoMovieChainBone;
  solve: ISolve;
}

/*
 * The mid bone of a prepared chain, whose solve is prepared with it.
 */
function preparePreparedPlaced(
  props: AutoMovieEngineMotionChainTwist.ISource,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  prepared: IAutoMoviePreparedChainPlant,
  rig: AutoMovieEngineMotionKinematics.IHingedChainFitRig | undefined,
  solve: ISolve,
): (pose: IAutoMoviePose) => IPlaced {
  const frames: ReturnType<typeof prepareResolvePreparedChainFrames> =
    prepareResolvePreparedChainFrames({
      prepared,
      jointAxes: axes,
      restFrames: props.restFrames,
      ...(rig === undefined ? {} : { rig }),
    });
  return (pose: IAutoMoviePose): IPlaced => ({
    world: frames.lower(pose.joints),
    solve,
  });
}

/*
 * The mid bone and the solve of a chain without a preparation, by forward
 * kinematics in topology order, each bone once.
 */
function preparePlaced(
  props: AutoMovieEngineMotionChainTwist.ISource,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  effectorRest: IAutoMovieQuaternion,
  prepareSolve: (
    rest: IAutoMovieQuaternion,
    restInverse: IAutoMovieQuaternion,
  ) => ISolve,
): (pose: IAutoMoviePose) => IPlaced {
  const { chain, skeleton }: AutoMovieEngineMotionChainTwist.ISource = props;
  const topology: IAutoMovieSkeletonTopology =
    props.topology ?? AutoMovieEngineKinematics.indexSkeletonTopology(skeleton);
  const resolve: (pose: IAutoMoviePose) => readonly IAutoMovieResolvedBone[] =
    AutoMovieEngineKinematics.prepareResolvePose(
      skeleton,
      axes,
      props.restFrames,
      topology,
    );
  const baseRotation: ReturnType<
    typeof prepareResolveChainEffectorBaseRotation
  > = prepareResolveChainEffectorBaseRotation({
    ...props,
    topology,
    jointAxes: axes,
  });
  return (pose: IAutoMoviePose): IPlaced => {
    let lower: IAutoMovieResolvedBone | undefined;
    let effector: IAutoMovieResolvedBone | undefined;
    for (const bone of resolve(pose)) {
      if (bone.bone === chain.lower) lower = bone;
      if (bone.bone === chain.effector) effector = bone;
    }
    const rest: IAutoMovieQuaternion =
      effector === undefined
        ? effectorRest
        : baseRotation(pose, lower!, effector);
    return {
      world: lower!,
      solve: prepareSolve(rest, AutoMovieEngineQuaternion.inverse(rest)),
    };
  };
}
