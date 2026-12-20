import type { AutoMovieCompilerSide, IAutoMovieCompilerResult } from "../compiler";
import type { IAutoMovieExportEvaluation, IAutoMovieExportOptions, IAutoMovieExportProduction, IAutoMovieExportSelection, IAutoMovieExportTimeline } from "../export";
import type { IAutoMovieGarmentCut } from "../garment";
import type { IAutoMovieModelPublication } from "../model";
import type { IAutoMoviePerformanceReader } from "../motion";
import type { AutoMovieFilmFindingKind } from "./AutoMovieFilmFindingKind";
import type { IAutoMovieProductionReader } from "./IAutoMovieProductionReader";

/**
 * Captures and encoded channels for a retained production. The compiler binds
 * plan identity to the reader and delivery request. Reject a foreign plan.
 */
export interface IAutoMovieFilmDeliveryPlan {
  readonly type: "plan";
  /** Encoded targets and reference values for exchange, before byte conversion. */
  readonly expected: IAutoMovieFilmDeliveryPlan.IContent;
  readonly segments: readonly IAutoMovieFilmDeliveryPlan.ISegment[];
  /** Limits include all detached source data and refinement probes. */
  readonly reservations: readonly IAutoMovieFilmDeliveryPlan.IReservation[];
  /** Discard the plan after success, refinement, refusal or cancellation. */
  release(): void;
}

export namespace IAutoMovieFilmDeliveryPlan {
  /** Source identity comes from the retained subject, never a caller version. */
  export type IRequest = Omit<IAutoMovieExportOptions, "revision"> & (
    | IProduction
    | { readonly type: "model"; readonly model: IAutoMovieModelPublication; readonly evaluation: IAutoMovieExportEvaluation }
    | { readonly type: "garment"; readonly cut: IAutoMovieGarmentCut }
    | {
        readonly type: "performance";
        readonly performance: IAutoMoviePerformanceReader;
        readonly evaluation: IAutoMovieExportEvaluation;
        readonly placements?: IAutoMovieExportSelection["placements"];
      }
  );

  export interface IProduction {
    readonly type: "production";
    readonly production: IAutoMovieProductionReader;
    readonly evaluation: IAutoMovieExportProduction["evaluation"];
    /** Omit when no editorial timeline is requested. */
    readonly media?: IAutoMovieExportTimeline["media"];
  }

  /** The decoder must supply all channels and static bindings independently. */
  export interface IContent {
    readonly channels: readonly IChannel[];
    readonly resources: readonly IResource[];
  }

  /** Static destination payloads in destination order, including resource links. */
  export interface IResource {
    readonly type: "node" | "geometry" | "skin" | "morph" | "camera" | "light" | "material" | "texture" | "image";
    readonly path: readonly string[];
    readonly property: string;
    readonly value: string | boolean | readonly number[] | Uint8Array;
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

  /** Ordered source binding and destination node/property, including displaced knots. */
  export interface IChannel {
    readonly entryId: string;
    readonly path: readonly string[];
    readonly node: number;
    readonly property: "translation" | "rotation" | "scale" | "weights";
    readonly interpolation: "STEP" | "LINEAR" | "CUBICSPLINE";
    /** Encoded seconds relative to segment origin. */
    readonly times: readonly number[];
    /** One tuple per key. Cubic order is incoming derivative, value, outgoing derivative per encoded second. */
    readonly values: readonly (readonly number[])[];
  }
}
