import type { AutoMovieCompilerSide, IAutoMovieCompilerResult } from "../compiler";
import type { IAutoMovieExportProduction, IAutoMovieExportTimeline } from "../export";
import type { AutoMovieFilmFindingKind } from "./AutoMovieFilmFindingKind";
import type { IAutoMovieProductionReader } from "./IAutoMovieProductionReader";

/**
 * Captures and encoded channels for a retained production. The compiler binds
 * plan identity to the reader and delivery request. Reject a foreign plan.
 */
export interface IAutoMovieFilmDeliveryPlan {
  readonly type: "plan";
  readonly segments: readonly IAutoMovieFilmDeliveryPlan.ISegment[];
  /** Limits include all detached source data and refinement probes. */
  readonly reservations: readonly IAutoMovieFilmDeliveryPlan.IReservation[];
  /** Discard the plan after success, refinement, refusal or cancellation. */
  release(): void;
}

export namespace IAutoMovieFilmDeliveryPlan {
  /** A retained production supplies the source identity, including one-shot edits. */
  export interface IRequest extends Omit<IAutoMovieExportProduction, "revision" | "production" | "type"> {
    readonly production: IAutoMovieProductionReader;
    /** Omit when no editorial timeline is requested. */
    readonly media?: IAutoMovieExportTimeline["media"];
  }

  export interface ISegment {
    readonly entryId: string;
    /** Production seconds, followed by the corresponding shot range or null for a gap. */
    readonly output: readonly [start: number, end: number];
    readonly source: readonly [start: number, end: number] | null;
    /** Production second at encoded time zero. */
    readonly origin: number;
    readonly probes: readonly IProbe[];
  }

  export interface IProbe {
    readonly second: number;
    readonly side: AutoMovieCompilerSide;
    /** Qualified source paths in binding order. */
    readonly channels: readonly (readonly string[])[];
  }

  export interface IReservation {
    readonly entryId: string;
    /** Maximum bytes the consumer can retain until release. */
    readonly bytes: number;
    /** Only this entry's probes are valid. Copy borrowed rows before the next read. */
    capture(probe: IProbe): IAutoMovieCompilerResult<readonly Float64Array[], AutoMovieFilmFindingKind | "stale">;
  }

  /** Decoded destination values in channel order, including displaced knots. */
  export interface IChannel {
    readonly entryId: string;
    readonly path: readonly string[];
    readonly interpolation: "STEP" | "LINEAR" | "CUBICSPLINE";
    /** Encoded seconds relative to segment origin. */
    readonly times: readonly number[];
    /** One tuple per key. Cubic tuples include both tangents. */
    readonly values: readonly (readonly number[])[];
  }
}
