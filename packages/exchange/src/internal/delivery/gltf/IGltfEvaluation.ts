import type {
  IAutoMovieExportError,
  IAutoMovieExportObservation,
  IAutoMovieFilmDeliveryGeneration,
  IAutoMovieGeometry,
  IAutoMovieImage,
} from "@automovie/interface";

import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfClipTargets } from "./IGltfClipTargets";
import type { IGltfGeometryBlock } from "./IGltfGeometryBlock";
import type { IGltfLevers } from "./IGltfLevers";
import type { IGltfPayload } from "./IGltfPayload";
import type { indexGltfAnimation } from "./indexGltfAnimation";

/** Defer all provider reads until the entire batch has valid static bindings. */
export interface IGltfEvaluation {
  /** An external timeline can own duration beyond the last changing key. */
  readonly editorial: boolean;
  /** The file clock adds a shot offset before encoding the animation times. */
  readonly joined: boolean;
  origin?: string;

  /** Whether entries carry the names of the source. */
  readonly names: "source" | "none";

  /** The names of a file that several documents share, so that each stays distinct in it. */
  readonly name?: IGltfAsset["name"];
  readonly influences: {
    readonly study: IAutoMovieFilmDeliveryGeneration.IInfluence;
    readonly evidence: IAutoMovieExportObservation[];
  }[];
  readonly targets: IGltfClipTargets[];

  /** The greatest levers of all documents. The bound on the surface is divided by them. */
  readonly levers: IGltfLevers;

  /** Local streams and embedded payloads live only through static planning. */
  readonly geometry?: Map<IAutoMovieGeometry, IGltfGeometryBlock>;
  readonly images?: Map<IAutoMovieImage, IGltfPayload>;

  /** Refuse any further access when a provider invalidates its lease. */
  readonly interruption: () => IAutoMovieExportError | null;

  /**
   * Morph weights of the file at rest. They are read before the film
   * compiler takes the nodes.
   */
  readonly defaults: (() => void)[];

  /** One independent evaluation per clip or snapshot, in request order. */
  readonly clips: ((
    plan: ReturnType<typeof indexGltfAnimation>,
  ) => IAutoMovieExportError | null)[];
}
