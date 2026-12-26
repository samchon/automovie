import type { AutoMovieCompilerSide } from "../compiler";
import type {
  IAutoMovieExportObservation,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
} from "../export";
import type { IAutoMovieFilmDeliveryGeneration } from "./IAutoMovieFilmDeliveryGeneration";
import type { IAutoMovieFilmDeliveryMeshes } from "./IAutoMovieFilmDeliveryMeshes";
import type { IAutoMovieFilmDeliveryModel } from "./IAutoMovieFilmDeliveryModel";
import type { IAutoMovieFilmDeliveryNode } from "./IAutoMovieFilmDeliveryNode";
import type { IAutoMovieFilmDeliveryPointer } from "./IAutoMovieFilmDeliveryPointer";
import type { IAutoMovieFilmDeliveryProduction } from "./IAutoMovieFilmDeliveryProduction";
import type { IAutoMovieFilmDeliveryScene } from "./IAutoMovieFilmDeliveryScene";

/**
 * What a file writes of one subject, and what it loses.
 *
 * It shares the arrays of the request and holds nothing that has to be released.
 */
export interface IAutoMovieFilmDeliveryPlan {
  readonly type: "plan";
  /**
   * What the file keeps of the subject, measured on the rounded numbers that a reader
   * of the file decodes, before any byte is written.
   */
  readonly outcomes: readonly IAutoMovieExportOutcome[];
  /**
   * Worst positional displacement in metres per requested influence study.
   *
   * Preserve request order and the witnessing clip, probe and vertex across
   * all clips in the bound document. Empty when no studies were requested.
   */
  readonly influences: readonly IAutoMovieExportObservation[];
  /** Encoded targets and reference values for exchange, before byte conversion. */
  readonly expected: IAutoMovieFilmDeliveryPlan.IContent;
  readonly segments: readonly IAutoMovieFilmDeliveryPlan.ISegment[];
}

export namespace IAutoMovieFilmDeliveryPlan {
  /** Source identity comes from the retained subject, never a caller version. */
  export type IRequest =
    | IAutoMovieFilmDeliveryGeneration
    | (Omit<IAutoMovieExportOptions, "revision"> & (
        | IAutoMovieFilmDeliveryProduction
        | IAutoMovieFilmDeliveryScene
        | IAutoMovieFilmDeliveryMeshes
        | IAutoMovieFilmDeliveryModel
      ));

  /** The writer identifies the destination. The compiler supplies the reference curve. */
  export type IBinding =
    | Omit<IAutoMovieFilmDeliveryNode, "times" | "values" | "interpolation">
    | Omit<IAutoMovieFilmDeliveryPointer, "times" | "values" | "interpolation">;

  /** Channels before they are rounded, and what the film compiler was told of the rest. */
  export interface IContent {
    readonly channels: readonly IAutoMovieFilmDeliveryPlan.IChannel[];
    readonly resources: readonly IAutoMovieFilmDeliveryPlan.IResource[];
  }

  /** Static destination payloads in destination order, including resource links. */
  export interface IResource {
    readonly type: "node" | "geometry" | "skin" | "morph" | "camera" | "light" | "material" | "texture" | "image";
    readonly path: readonly string[];
    readonly property: string;
    readonly value: string | boolean | readonly number[] | Float32Array | Uint8Array | Uint16Array | Uint32Array;
  }

  export interface ISegment {
    readonly entryId: string;
    /** Production seconds for edits, subject-local seconds for independent exports. */
    readonly output: readonly [start: number, end: number];
    /** Shot-local seconds, null when the segment has no shot. */
    readonly source: readonly [start: number, end: number] | null;
    /** Output second at encoded time zero. */
    readonly origin: number;
    readonly probes: readonly IAutoMovieFilmDeliveryPlan.IProbe[];
  }

  export interface IProbe {
    /** Seconds on the segment output clock, before subtracting its origin. */
    readonly second: number;
    /**
     * Omit for the value at this instant, including a terminal key.
     *
     * A limit is a separate probe. At a step, equal one-sided limits
     * across two sources do not establish which value owns the key.
     */
    readonly side?: AutoMovieCompilerSide;
    /** Qualified source paths in binding order. */
    readonly channels: readonly (readonly string[])[];
  }

  /** Target a supported property of a bound destination. */
  export type IChannel = IAutoMovieFilmDeliveryNode | IAutoMovieFilmDeliveryPointer;

  /** Ordered source binding and encoded knots shared by both target forms. */
  export interface IStream {
    readonly entryId: string;
    readonly path: readonly string[];
    readonly interpolation: "STEP" | "LINEAR" | "CUBICSPLINE";
    /** Encoded seconds relative to segment origin. */
    readonly times: readonly number[];
    /** One tuple per key. Cubic order is incoming derivative, value, outgoing derivative per encoded second. */
    readonly values: readonly (readonly number[])[];
  }
}
