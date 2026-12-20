import type { AutoMovieCompilerSide, IAutoMovieCompilerReader, IAutoMovieCompilerResult } from "../compiler";
import type { IAutoMovieCompilerVerdict } from "../errors";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "../geometry";
import type { IAutoMovieMesh } from "../model";
import type { IAutoMovieWorldBounds } from "../production";
import type { IAutoMovieMotionOccurrence } from "./command/IAutoMovieMotionOccurrence";
import type { IAutoMovieMotionInterval } from "./schedule/IAutoMovieMotionInterval";
import type { IAutoMovieMotionSample } from "./schedule/IAutoMovieMotionSample";

/**
 * Prepared performance on the film clock. Reads include both endpoints for
 * posing. Refuse nonfinite times, requests beyond the interval and limits on
 * an absent side. The closing pose never emits a terminal event.
 * Every sample owns its writable buffers and survives later binds or edits.
 */
export interface IAutoMoviePerformanceReader extends IAutoMovieCompilerReader<
  IAutoMoviePerformanceReader.IInstant,
  IAutoMovieCompilerResult<IAutoMoviePerformanceReader.ISample>
> {
  readonly interval: IAutoMovieMotionInterval;
  /** Half-open events in film time, preserving effect order at ties. */
  readonly events: readonly IAutoMoviePerformanceReader.IEvent[];
  /** Prop custody used for exact reconstruction between recording samples. */
  readonly custody: readonly IAutoMoviePerformanceReader.ICustody[];
}

export namespace IAutoMoviePerformanceReader {
  /** Omission requests the value at the instant. Rates at a kink are null. */
  export interface IInstant {
    readonly filmSecond: number;
    readonly side?: AutoMovieCompilerSide;
  }

  /** Empty selects no performers. Omit the list for all. */
  export interface IRequest {
    readonly performers?: readonly string[];
    /** Omit for the full performance. */
    readonly interval?: IAutoMovieMotionInterval;
    /** Omit or supply an empty list for pose-only output. */
    readonly display?: readonly string[];
  }

  export interface ISample {
    readonly filmSecond: number;
    readonly performers: readonly ISubject[];
  }

  export interface ISubject {
    readonly id: string;
    /** Local to world, in metres. */
    readonly root: IAutoMovieRigidTransform;
    /** Null for rigid objects without an articulated pose. */
    readonly motion: IAutoMovieMotionSample | null;
    /** Null at a discontinuity with no unique rate. */
    readonly velocity: IAutoMovieVector3 | null;
    /** World radians per film second. Null at an unresolved two-sided limit. */
    readonly angularVelocity: IAutoMovieVector3 | null;
    /** Complete corrected meshes in model metres. Empty if display was omitted. */
    readonly surfaces: readonly IAutoMovieMesh[];
  }

  export interface IEvent {
    readonly performer: string;
    readonly anchor: string;
    readonly occurrence: IAutoMovieMotionOccurrence;
    readonly name: string;
    readonly filmSecond: number;
  }

  export interface ICustody {
    readonly interval: IAutoMovieMotionInterval;
    readonly prop: string;
    readonly carrier: string;
    readonly site: string;
    /** Prop to carrier site in metres. */
    readonly frame: IAutoMovieRigidTransform;
  }

  /** A projection includes ancestor tracks and all interpolation support. */
  export interface IWindow {
    readonly performance: string;
    readonly performer: string;
    readonly interval: IAutoMovieMotionInterval;
    /** Omit for all joints. Empty requests the root alone. */
    readonly joints?: readonly string[];
  }

  /** Absence of a bound forbids inferring a proof from sampled poses. */
  export interface IBound {
    readonly interval: IAutoMovieMotionInterval;
    /** World metres enclosing every point of the selected shape. */
    readonly bounds: IAutoMovieWorldBounds;
    /** World metres per film second, null when no finite bound is known. */
    readonly maximumSpeed: number | null;
  }

  export interface IInspection {
    readonly interval: IAutoMovieMotionInterval;
    readonly pair: readonly [first: string, second: string];
    readonly representation: "proxy" | "display";
    /** Required separation in metres, including contact at zero. */
    readonly clearance: number;
  }

  export interface IAssessment extends IInspection {
    readonly verdict: IAutoMovieCompilerVerdict;
  }
}
