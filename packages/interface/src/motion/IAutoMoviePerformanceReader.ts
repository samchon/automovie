import type { AutoMovieCompilerSide, IAutoMovieCompilerReader, IAutoMovieCompilerResult, IAutoMovieCompilerSelection } from "../compiler";
import type { IAutoMovieCompilerVerdict } from "../errors";
import type { IAutoMovieRigidTransform, IAutoMovieTransform, IAutoMovieVector3 } from "../geometry";
import type { IAutoMovieMesh } from "../model";
import type { IAutoMovieWorldBounds } from "../production";
import type { IAutoMovieSoftBodySurface } from "../soft";
import type { IAutoMovieMotionPerformance } from "./IAutoMovieMotionPerformance";
import type { IAutoMovieMotionPlacement } from "./IAutoMovieMotionPlacement";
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
  /** Occurrences in authored order, including each declared overlay. */
  readonly actions: readonly IAutoMoviePerformanceReader.IAction[];
  /** Half-open events in film time, preserving effect order at ties. */
  readonly events: readonly IAutoMoviePerformanceReader.IEvent[];
  /** Prop custody used for exact reconstruction between recording samples. */
  readonly custody: readonly IAutoMoviePerformanceReader.ICustody[];
}

export namespace IAutoMoviePerformanceReader {
  /** A reader selects its retained source, including one-shot declarations. */
  export type ISource =
    | string
    | IAutoMovieCompilerSelection<"performance">
    | IAutoMovieMotionPerformance
    | IAutoMoviePerformanceReader;

  export interface IAction {
    readonly performer: string;
    readonly action: string;
    readonly program: string;
    readonly occurrence: IAutoMovieMotionOccurrence;
    /** Null outside a mutual act. */
    readonly role: string | null;
    /** Id of the underlying action, null on the base track. */
    readonly overlay: string | null;
    /** Entry and played interval in film seconds. */
    readonly entry: number;
    readonly interval: IAutoMovieMotionInterval;
    /** Film second, null if no decisive event was declared. */
    readonly decisive: number | null;
    readonly events: readonly IEvent[];
  }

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
    /** Omit or supply an empty list to skip site and rigid part projections. */
    readonly frames?: readonly IFrameRequest[];
  }

  export interface IFrameRequest {
    readonly performer: string;
    /** A displayed site includes skin and contact corrections. */
    readonly type: "part" | "site" | "display-site" | "joint";
    /** Each assembly in order, then a literal local id. */
    readonly path: readonly [string, ...string[]];
  }

  export interface IFrame extends IFrameRequest {
    /** Requested local frame to world, translation in metres. */
    readonly world: IAutoMovieTransform;
  }

  export interface ISample {
    readonly filmSecond: number;
    readonly performers: readonly ISubject[];
  }

  export interface ISubject {
    readonly id: string;
    /** Null for a new instance. An existing placement replaces its rest draw. */
    readonly placement: IAutoMovieMotionPlacement | null;
    /** Requested part, site and joint transformations in request order. */
    readonly frames: readonly IFrame[];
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
    /** Displayed textile layers from inside to outside. */
    readonly layers: readonly IAutoMovieSoftBodySurface[];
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
    readonly performance: ISource;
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
