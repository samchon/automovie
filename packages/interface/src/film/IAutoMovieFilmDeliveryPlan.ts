import type { IAutoMovieDeliveryCrop, IAutoMovieShot } from "../cinematics";
import type { AutoMovieCompilerSide, IAutoMovieCompilerUse } from "../compiler";
import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type { IAutoMovieExportEvaluation, IAutoMovieExportOptions, IAutoMovieExportProduction, IAutoMovieExportSelection, IAutoMovieExportTimeline } from "../export";
import type { IAutoMovieGarmentCut } from "../garment";
import type { IAutoMovieModelPublication } from "../model";
import type { IAutoMoviePerformanceReader } from "../motion";
import type { IAutoMovieScene } from "../scene";
import type { AutoMovieFilmFindingKind } from "./AutoMovieFilmFindingKind";
import type { IAutoMovieFilmShotKey } from "./IAutoMovieFilmShotKey";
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
    | IScene
    | { readonly type: "model"; readonly model: IAutoMovieModelPublication; readonly evaluation: IAutoMovieExportEvaluation }
    | { readonly type: "garment"; readonly cut: IAutoMovieGarmentCut }
    | {
        readonly type: "performance";
        readonly performance: IAutoMoviePerformanceReader;
        readonly evaluation: IAutoMovieExportEvaluation;
        readonly placements?: IAutoMovieExportSelection["placements"];
      }
  );

  /**
   * A staged scene can be exported without a cut. A selected camera comes
   * from one shot on this scene. Reject mismatched owners and invalid crops.
   */
  export type IScene = {
    readonly type: "scene";
    readonly scene: IAutoMovieCompilerUse<IAutoMovieScene>;
    readonly evaluation: IAutoMovieExportEvaluation;
  } & (
    | { readonly camera?: never; readonly aspectRatio?: never; readonly crop?: never }
    | {
        readonly camera: string | IAutoMovieFilmShotKey | IAutoMovieShot;
        /** Positive width divided by height before applying the crop. */
        readonly aspectRatio: number;
        readonly crop?: Readonly<IAutoMovieDeliveryCrop>;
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
    capture(probe: IProbe): IAutoMovieResult<readonly Float64Array[], IAutoMovieCompilerFinding<AutoMovieFilmFindingKind | "stale">, null>;
  }

  /**
   * glTF-Validator 40a561dad1bf khr_animation_pointer.dart lines 52–59.
   * A pointer must resolve to a supported property of a bound destination.
   */
  export type IChannel = IStream & (
    | {
        readonly node: number;
        readonly property: "translation" | "rotation" | "scale" | "weights";
        readonly pointer?: never;
      }
    | { readonly property: "pointer"; readonly pointer: `/${string}`; readonly node?: never }
  );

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
