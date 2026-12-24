import type {
  IAutoMovieExportObservation,
  IAutoMovieMesh,
  IAutoMovieMeshPartSkin,
  IAutoMovieMeshSkin,
} from "@automovie/interface";

import type { IGltfCoordinates } from "./IGltfCoordinates";
import type { IGltfInfluencePlan } from "./IGltfInfluencePlan";
import type { IGltfMorphPlan } from "./IGltfMorphPlan";
import type { IGltfTangents } from "./IGltfTangents";
import type { IGltfUvSet } from "./IGltfUvSet";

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

  /** Coordinate sets of the source by number, without those it lacks. */
  readonly uvs: ReadonlyMap<number, IGltfUvSet>;

  /** Mapped coordinate sets by their binding, shared by the materials that name them. */
  readonly coordinates: Map<string, IGltfCoordinates>;

  /** Tangent frames by the binding of the coordinates they follow. */
  readonly tangents: Map<string, IGltfTangents>;

  /** Topology proof evaluated once if a volume consumes it. */
  closed?: boolean;

  /** Local attribute narrowing errors shared by every instance. */
  readonly evidence: IAutoMovieExportObservation[];
  /** The skin of the source, absent when its influences could not be packed. */
  readonly skin?: IAutoMovieMeshSkin | IAutoMovieMeshPartSkin;
  /** Maximum coefficient error after narrowing across all influence banks. */
  readonly influences?: IGltfInfluencePlan;
  /** One stable target order shared by every instance of this mesh. */
  readonly morphs?: IGltfMorphPlan;

  /**
   * Attribute semantics and accessor indices, without the coordinate sets, whose
   * numbers depend on the material.
   */
  readonly attributes: Record<string, number>;

  /** Index accessor for indexed geometry. */
  readonly indices?: number;

  /**
   * Mesh indices keyed by the resolved destination material. The mesh of a skin that
   * could not be bound has no influences and stands at `-1 - material`.
   */
  readonly meshes: Map<number, number>;
}
