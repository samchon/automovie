import type { IMetaballReach } from "./IMetaballReach";
import type { IMetaballSupport } from "./IMetaballSupport";

/**
 * Immutable tile-level extraction frontier retained by a prepared metaball revision
 * so each tile retains the findings from its own cell and edge checks.
 */
export interface IMetaballFrontier {
  readonly spacing: number;
  readonly anchor: readonly [number, number, number];
  readonly start: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  readonly multiSupport: boolean;
  readonly supports: readonly IMetaballSupport[];
  /** DFS leaf visitation order of support IDs in the BVH used for this frontier. */
  readonly dfsOrder: readonly string[];
  /** Non-empty tiles by index, in ascending order. An absent index is an empty tile. */
  readonly tiles: ReadonlyMap<number, IMetaballFrontier.ITile>;
  /** Mesh that the tiles assemble to. */
  readonly mesh: IMetaballFrontier.IMesh;
  /** Conservative upper bound on unique lattice corners visited to produce this frontier. */
  readonly cornerCount: number;
  readonly peaks: ReadonlyMap<string, boolean>;
  readonly complete: boolean;
}

export namespace IMetaballFrontier {
  /** Own copy of an extracted mesh, from which an edit takes the tiles that it does not reach. */
  export interface IMesh {
    readonly positions: Float64Array;
    readonly normals: Float64Array;
    readonly indices: Uint32Array;
    /** Edge identity of each vertex. */
    readonly keys: Float64Array;
    /** First vertex that each tile introduces, in the order of `tiles`, and the vertex count at the end. */
    readonly vertexStarts: Uint32Array;
    /** First face of each tile, in the same order, and the face count at the end. */
    readonly faceStarts: Uint32Array;
    /** Reach of a mesh whose vertices all lie apart and have one fan each, or null where that is not known. */
    readonly simple: IMetaballReach | null;
  }

  /** One canonical edge-keyed vertex recorded for a non-empty tile. */
  export interface IVertex {
    readonly key: number;
    readonly pos: readonly [number, number, number];
    readonly normal: readonly [number, number, number];
  }

  /** Retained per-tile triangles and tile diagnostics. */
  export interface ITile {
    readonly vertices: readonly IVertex[];
    readonly triangles: readonly (readonly [number, number, number])[];
    /** Largest absolute density residual bound over cells that emitted faces. */
    readonly densityErrorBound: number;
    readonly unresolved: number;
  }

  /** Optional frontier handoff between prepared metaball revisions. */
  export interface IContext {
    readonly previous?: IMetaballFrontier;
    readonly onStore?: (next: IMetaballFrontier) => void;
    readonly onTileEvaluated?: (tx: number, ty: number, tz: number) => void;
  }
}
