import type {
  IAutoMovieExportError,
  IAutoMovieFilmDeliveryGeneration,
  IAutoMovieExportObservation,
  IAutoMovieGeometry,
  IAutoMovieImage,
} from "@automovie/interface";

import type { IGltfClipTargets } from "./IGltfClipTargets";
import type { IGltfGeometryBlock } from "./IGltfGeometryBlock";
import type { IGltfPayload } from "./IGltfPayload";
import type { indexGltfAnimation } from "./indexGltfAnimation";

/** Defer all provider reads until the entire batch has valid static bindings. */
export interface IGltfEvaluation {
  /** An external timeline can own duration beyond the last changing key. */
  readonly editorial: boolean;
  origin?: string;

  /** Whether entries carry the names of the source. */
  readonly names: "source" | "none";
  readonly influences: {
    readonly study: IAutoMovieFilmDeliveryGeneration.IInfluence;
    readonly evidence: IAutoMovieExportObservation[];
  }[];
  readonly targets: IGltfClipTargets[];

  /** Local streams and embedded payloads live only through static planning. */
  readonly geometry?: Map<IAutoMovieGeometry, IGltfGeometryBlock>;
  readonly images?: Map<IAutoMovieImage, IGltfPayload>;

  /** Refuse any further access when a provider invalidates its lease. */
  readonly interruption: () => IAutoMovieExportError | null;

  /**
   * Delivered sources of every snapshot or sampled channel. Their animation
   * is baked whatever the provider returns, so its grant is checked first.
   */
  readonly bakes: string[][];

  /**
   * Morph weights and hidden nodes of the file at rest. They are read before the static
   * record of the file is taken, which the written file is compared with.
   */
  readonly defaults: (() => void)[];

  /** One independent evaluation per clip or snapshot, in request order. */
  readonly clips: ((plan: ReturnType<typeof indexGltfAnimation>) => IAutoMovieExportError | null)[];
}
