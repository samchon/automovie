import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePhysicalShape } from "../physics/IAutoMoviePhysicalShape";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieJointAxes } from "../skeleton/IAutoMovieJointAxes";
import type { IAutoMovieSkeleton } from "../skeleton/IAutoMovieSkeleton";
import type { IAutoMoviePose } from "./IAutoMoviePose";
import type { IAutoMovieRestFrame } from "./IAutoMovieRestFrame";
import type { IAutoMovieSkeletonPoseResolution } from "./IAutoMovieSkeletonPoseResolution";
import type { IAutoMovieSkeletonTopology } from "./IAutoMovieSkeletonTopology";

/**
 * Sequential digit closing against placed physical colliders.
 * AutoMovieCoreKinematicsChains.prepareCurlChainUntilContact checks positive
 * steps, one positive radius per bone and collider dimensions; callers supply
 * nonempty ordered chains, finite frames and matching topology.
 *
 * @todo Waits for the engine to solve a chain of any length between two ends to
 *   a required accuracy. Then that request and its remaining error replace this
 *   type.
 */
export namespace IAutoMovieCurlChainUntilContact {
  /** The curl request. */
  export interface IInput {
    /** The rig, whose range of motion caps every flexion. */
    skeleton: IAutoMovieSkeleton;

    /** The pose to curl; only the chains' flexions change. */
    pose: IAutoMoviePose;

    /**
     * Chains in closing order, each nonempty and proximal to distal. Empty
     * input changes no joints; an empty individual chain is not supported.
     */
    chains: readonly IAutoMovieCurlChainUntilContact.IChain[];

    /**
     * Object colliders in the pose's world frame. Empty input curls to the
     * permitted limits and reports infinite gap.
     */
    colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[];

    /** Search step, degrees; 1 when absent. */
    step?: number;

    /** Clinical axes, as `resolvePose` takes them. */
    jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;

    /** Clinical rest frames, as `resolvePose` takes them. */
    restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;

    /** Topology of the same skeleton, reused across evaluations. */
    topology?: IAutoMovieSkeletonTopology;

    /**
     * Explicit immutable rig of this same skeleton/axes/frames/topology. The
     * synchronous curl fixes root and non-current-chain records; each chain
     * prepares its actual first trial then admits complete current-chain edits.
     * Absent, raw full-walk resolution preserves live-input behavior.
     */
    resolution?: IAutoMovieSkeletonPoseResolution.IRig;
  }

  /** One closing chain, a digit. */
  export interface IChain {
    /** Its bones from proximal to distal, each the parent of the next. */
    bones: readonly AutoMovieHumanoidBone[];

    /**
     * The distal phalanx's end in the last bone's rest frame relative to its
     * joint, metres.
     */
    tip: IAutoMovieVector3;

    /**
     * Each phalanx's capsule radius, metres, one per bone in the same order;
     * each positive.
     */
    radii: readonly number[];
  }

  /** One collider of the object, in world metres. */
  export interface ICollider {
    /** The shape; its own `transform` is relative to `frame`. */
    shape: IAutoMoviePhysicalShape;

    /** The shape owner's world frame. */
    frame: IColliderFrame;

    /**
     * Additional separation in metres from this obstacle during closure.
     * Omit for a surface that the chain must touch.
     *
     * @minimum 0
     */
    clearance?: number;

    /**
     * The measured neutral overlap of two adjacent proximal capsules, when
     * present.
     */
    restOverlap?: IRestOverlap;
  }

  /** The overlap one capsule shares with a named chain bone in the neutral rig. */
  export interface IRestOverlap {
    /** The one chain bone eligible for this overlap. */
    bone: AutoMovieHumanoidBone;

    /**
     * Maximum depth within the common root region, metres and positive.
     *
     * @exclusiveMinimum 0
     */
    depth: number;

    /** Share of the chain bone's core, measured from its root, that may overlap. */
    chainShare: number;

    /** Share of this collider's core, from its end nearest the owning joint. */
    colliderShare: number;
  }

  /** The frame object of {@link ICollider}. */
  export interface IColliderFrame {
    /**
     * Owner's world translation in metres; the shape's own transform is
     * composed after it.
     */
    position: IAutoMovieVector3;
    /** Unit rotation from owner-local coordinates to the pose's world frame. */
    rotation: IAutoMovieQuaternion;
  }

  /** The curl. */
  export interface IResult {
    /**
     * New shallow pose and joints array with tested flexions replaced;
     * untouched joint records and other pose members may be shared with input.
     */
    pose: IAutoMoviePose;

    /** Each chain's outcome, in input order. */
    chains: IAutoMovieCurlChainUntilContact.IChainResult[];
  }

  /** One chain's outcome. */
  export interface IChainResult {
    /** The input chain's bone array, retained by reference in the result. */
    bones: readonly AutoMovieHumanoidBone[];

    /** Each joint's final flexion, degrees. */
    flexion: number[];

    /**
     * Least capsule-to-collider gap less its requested clearance, in metres.
     * Near zero at the first permitted stop,
     * positive at a ROM stop, Infinity without colliders. Existing penetration
     * can remain negative because the solver only closes, never opens.
     */
    gap: number;
  }
}
