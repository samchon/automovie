import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanJointName } from "./construction/AutoMovieHumanJointName";
import type { AutoMovieHumanPoseChannel } from "./rig/AutoMovieHumanPoseChannel";

/**
 * Sourced anatomical constraints in the shared skeleton's joint order.
 *
 * Motion and physics read this same table. Momentum's skeleton_state.cpp:86–121
 * describes the transform convention. Each limit needs separate evidence.
 */
export interface IAutoMovieHumanJointTable {
  /** Joint-local facts. Unsupported channels have no entry. */
  readonly joints: readonly IAutoMovieHumanJointTable.IJoint[];
}

export namespace IAutoMovieHumanJointTable {
  /** Constraints for one shared pivot. */
  export interface IJoint {
    /** Anatomical identity on the shared skeleton. */
    readonly bone: AutoMovieHumanJointName;
    /** Supported clinical channels in rotation order. */
    readonly axes: readonly IAutoMovieHumanJointTable.IAxis[];
    /** Supported cross-channel relations, empty when none are known. */
    readonly couplings: readonly IAutoMovieHumanJointTable.ICoupling[];
  }

  /** A measured direction with independent range and effort evidence. */
  export interface IAxis {
    /** Named authoring coordinate including side, distinct from the rig axis. */
    readonly path: AutoMovieHumanPoseChannel;
    readonly channel: "flexion" | "abduction" | "twist" | "forward" | "lateral";
    readonly unit: "deg" | "mm";
    /** Clinical coordinate at rig rest. A null joint axis selects this value. */
    readonly neutral: number;
    /** Positive unit axis in joint-local canonical rest. */
    readonly direction: IAutoMovieVector3;
    /** Source for the axis only. */
    readonly source: string;
    /** Inclusive limits in this axis's unit. Absence supplies no range verdict. */
    readonly range?: IAutoMovieHumanJointTable.IRange;
    /** Magnitude for positive rotation. Missing effort cannot power a drive. */
    readonly positive?: IAutoMovieHumanJointTable.ILimit;
    /** Independently measured reverse effort. Never mirror the positive value. */
    readonly negative?: IAutoMovieHumanJointTable.ILimit;
  }

  /** One directional bound, with its own domain of applicability. */
  export interface ILimit {
    /**
     * Measured effort in the stated direction.
     *
     * @minimum 0
     */
    readonly magnitude: number;
    readonly unit: "N m" | "N";
    /** Measurement protocol and applicable population. */
    readonly protocol: string;
    /** Reference locating the measured bound. */
    readonly source: string;
  }

  /** A compiler-owned relation with one or more named clinical inputs. */
  export interface ICoupling {
    readonly inputs: readonly [AutoMovieHumanPoseChannel, ...AutoMovieHumanPoseChannel[]];
    readonly output: AutoMovieHumanPoseChannel;
    /** Pose-dependent intervals and linked travel remain distinct. */
    readonly quantity: "range" | "coordinate";
    /** Reference for this relation. */
    readonly source: string;
  }

  export interface IRange {
    readonly min: number;
    readonly max: number;
    readonly source: string;
  }
}
