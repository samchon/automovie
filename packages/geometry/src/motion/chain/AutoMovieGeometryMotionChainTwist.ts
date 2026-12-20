import type {
  AutoMovieHumanoidBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { chainTwistPrepareSplit } from "../../internal/motion-chain-twist/chainTwistPrepareSplit";
import { chainTwistPrepareWithProjection } from "../../internal/motion-chain-twist/chainTwistPrepareWithProjection";
import { AutoMovieGeometryMotionDistalTwist } from "./AutoMovieGeometryMotionDistalTwist";
import type { AutoMovieGeometryMotionKinematics } from "./AutoMovieGeometryMotionKinematics";

/** A distal pose and its selected solve's completed effector projection. */
export namespace AutoMovieGeometryMotionChainTwist {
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
    rig?: AutoMovieGeometryMotionKinematics.IHingedChainFitRig,
  ): (
    pose: IAutoMoviePose,
    rotation: IAutoMovieQuaternion,
    near?: IAutoMovieFitChainToTargetProps["near"],
  ) => IAutoMoviePose {
    return chainTwistPrepareSplit(props, axes, prepared, rig);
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
    projection: AutoMovieGeometryMotionDistalTwist.IProjection | undefined;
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
    rig?: AutoMovieGeometryMotionKinematics.IHingedChainFitRig,
  ): (
    pose: IAutoMoviePose,
    rotation: IAutoMovieQuaternion,
    near?: IAutoMovieFitChainToTargetProps["near"],
  ) => IResult {
    return chainTwistPrepareWithProjection(props, axes, prepared, rig);
  }
}
