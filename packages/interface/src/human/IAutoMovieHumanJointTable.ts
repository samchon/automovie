import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanJointName } from "./construction/AutoMovieHumanJointName";

/**
 * Sourced anatomical constraints in the shared skeleton's joint order.
 * Motion and physics read this same table. Momentum's skeleton_state.cpp:86–121
 * provides the transform convention, not anatomical limits.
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
    readonly axes: readonly IAxis[];
    /** Supported cross-channel relations, empty when none are known. */
    readonly couplings: readonly ICoupling[];
  }

  /** A measured direction with independent range and effort evidence. */
  export interface IAxis {
    /** Positive clinical rotation. */
    readonly channel: "flexion" | "abduction" | "twist";
    /** Positive unit axis in joint-local canonical rest. */
    readonly direction: IAutoMovieVector3;
    /** Source for the axis only. */
    readonly source: string;
    /** Inclusive degrees. Absence supplies no range verdict. */
    readonly range?: {
      readonly min: number;
      readonly max: number;
      readonly source: string;
    };
    /** Magnitude for positive rotation. Missing effort cannot power a drive. */
    readonly positive?: ILimit;
    /** Independently measured reverse effort. Never mirror the positive value. */
    readonly negative?: ILimit;
  }

  /** One directional bound, with its own domain of applicability. */
  export interface ILimit {
    /** Torque magnitude in N m. */
    readonly torque: number;
    /** Measurement protocol and applicable population. */
    readonly protocol: string;
    /** Reference locating the measured bound. */
    readonly source: string;
  }

  /** A sourced angular relation, expressed in clinical coordinates. */
  export interface ICoupling {
    /** Input joint. */
    readonly driver: AutoMovieHumanJointName;
    /** Input clinical channel. */
    readonly from: IAxis["channel"];
    /** Driven clinical channel of the enclosing joint. */
    readonly to: IAxis["channel"];
    /** Degrees of output per degree of input. */
    readonly ratio: number;
    /** Reference for this relation. */
    readonly source: string;
  }
}
