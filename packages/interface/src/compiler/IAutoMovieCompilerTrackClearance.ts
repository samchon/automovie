import type { IAutoMovieCompilerFinding } from "../errors/IAutoMovieCompilerFinding";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieMotionHumanColliders } from "../motion/human/templates/interaction/IAutoMovieMotionHumanColliders";
import type { IAutoMoviePhysicalShape } from "../physics/IAutoMoviePhysicalShape";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieJointAxes } from "../skeleton/IAutoMovieJointAxes";
import type { IAutoMovieJointConstraint } from "../skeleton/IAutoMovieJointConstraint";

/**
 * Continuous checks on recorded articulated motion.
 *
 * @todo Waits for the engine to resolve joints by the identifiers a rig
 *   declares. Then a joint identifier, resolved to an index once, replaces the
 *   bone names here.
 */
export interface IAutoMovieCompilerTrackClearance {
  /** Check a figure's collider proxies against fixed world solids. */
  certifyTrackClearance(
    input: IAutoMovieCompilerTrackClearance.IInput,
  ): IAutoMovieCompilerTrackClearance.IResult;
}

export namespace IAutoMovieCompilerTrackClearance {
  export interface IInput {
    track: ITrack;
    /** Zero-based figure group. */
    group: number;
    segments: readonly IAutoMovieMotionHumanColliders.ISegment[];
    obstacles: readonly IObstacle[];
    /** Permitted penetration in metres. */
    allowance: number;
    /** Inclusive film seconds, defaulting to the entire recording. */
    from?: number;
    to?: number;
    /** Maximum power-of-two subdivision count per key span, default 64. */
    finest?: number;
  }

  export interface ITrack {
    fps: number;
    frames: number;
    /** Exact terminal film second, otherwise (frames - 1) / fps. */
    duration?: number;
    /** Joint names per group in storage order, followed by prop groups. */
    orders: readonly (readonly string[])[];
    figures?: readonly IFigure[];
    /** Frame-major XYZ millimetres and XYZW quaternion components scaled by 32767. */
    values: Int16Array | Int32Array;
  }

  export interface IFigure {
    bones: readonly IJoint[];
    /** Exchange display X and Z to recover world space. Defaults to true. */
    reflected?: boolean;
    plants?: readonly IPlant[];
  }

  export interface IJoint {
    bone: string;
    parent: string | null;
    axes?: IAutoMovieJointAxes;
    constraint?: IAutoMovieJointConstraint | null;
    restRotation?: IAutoMovieQuaternion;
  }

  export interface IPlant {
    bone: string;
    /** World-fixed interval in film seconds. */
    start: number;
    end: number;
  }

  export interface IObstacle {
    subject: string;
    shapes: readonly IAutoMoviePhysicalShape[];
    /** Constant transform from obstacle space to world metres. */
    pose: IAutoMovieRigidTransform;
  }

  export interface IWitness {
    /** Film second. */
    time: number;
    bone: AutoMovieHumanoidBone;
    subject: string;
    /** Signed gap in metres, negative inside. */
    distance: number;
  }

  export interface IUncertified {
    /** Clipped film seconds. */
    from: number;
    to: number;
    /** Lower bound on signed distance in metres. */
    bound: number;
  }

  export interface IReport {
    intervals: number;
    /** Least sampled narrow-phase distance, null when all pairs were excluded. */
    least: IWitness | null;
    /** Deepest sampled violation per refuted span, in film order. */
    penetrations: IWitness[];
    /** Spans still unresolved at the subdivision limit, in film order. */
    uncertified: IUncertified[];
  }

  /** A valid report proves clearance only when both finding lists are empty. */
  export type IResult = IAutoMovieResult<IReport, IAutoMovieCompilerFinding, null>;
}
