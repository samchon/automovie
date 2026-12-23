import type {
  IAutoMovieExportObservation,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IGltfCoordinates } from "./IGltfCoordinates";
import type { IGltfInfluencePlan } from "./IGltfInfluencePlan";
import type { IGltfMorphPlan } from "./IGltfMorphPlan";
import type { IGltfTangents } from "./IGltfTangents";

/** One realized attribute set may back meshes with different materials. */
export interface IGltfGeometry {
  /** Realized local mesh for placement error and topology checks. */
  readonly source: IAutoMovieMesh;
  /** An exactly represented position stays exact under every common placement. */
  readonly exactPositions: boolean;
  /** Float32 positions shared by the writer, surface frames and error evaluation. */
  readonly positions: Float32Array;

  /** Normal directions consumed by tangent-space bindings. */
  readonly normals: Float32Array;

  /** The packed UV stream, when present. */
  readonly uvs: Float32Array | null;

  /** Mapped coordinate sets by their map, shared by the materials that name them. */
  readonly coordinates: Map<string, IGltfCoordinates>;

  /** Tangent frames by the map of the coordinates they follow. */
  readonly tangents: Map<string, IGltfTangents>;

  /** Topology proof evaluated once if a volume consumes it. */
  closed?: boolean;

  /** Local attribute narrowing errors shared by every instance. */
  readonly evidence: IAutoMovieExportObservation[];
  /** Maximum coefficient error after narrowing across all influence banks. */
  readonly influences?: IGltfInfluencePlan;
  /** One stable target order shared by every instance of this mesh. */
  readonly morphs?: IGltfMorphPlan;

  /** Attribute semantics and accessor indices. */
  readonly attributes: Record<string, number>;

  /** Index accessor for indexed geometry. */
  readonly indices?: number;

  /** Mesh indices keyed by the resolved destination material. */
  readonly meshes: Map<number, number>;
}
