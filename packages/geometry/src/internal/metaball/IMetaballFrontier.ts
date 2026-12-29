import type { IMetaballSupport } from "./IMetaballSupport";

/**
 * Immutable tile-level extraction frontier retained by a prepared metaball revision
 * so local edits only re-traverse tiles affected by changed support boxes and their
 * one-cell `isOutermost` face halo.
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
  /** Sparse map of non-empty tile index to retained tile snapshot (absent index = empty tile). */
  readonly tiles: ReadonlyMap<number, IMetaballFrontier.ITile>;
  /** Conservative upper bound on unique lattice corners visited to produce this frontier. */
  readonly cornerCount: number;
  readonly peaks: ReadonlyMap<string, boolean>;
  readonly complete: boolean;
}

export namespace IMetaballFrontier {
  /** One canonical edge-keyed vertex recorded for a non-empty tile. */
  export interface IVertex {
    readonly key: number;
    readonly pos: readonly [number, number, number];
    readonly normal: readonly [number, number, number];
  }

  /** Retained per-tile triangles, border outside-corners and tile diagnostics. */
  export interface ITile {
    readonly vertices: readonly IVertex[];
    readonly triangles: readonly (readonly [number, number, number])[];
    /** Lattice corner IDs near this tile's boundary whose level is `<= 0`. */
    readonly boundaryZero: readonly number[];
    readonly unresolved: number;
    readonly meshComplete: boolean;
  }

  /** Optional frontier handoff between prepared metaball revisions. */
  export interface IContext {
    readonly previous?: IMetaballFrontier;
    readonly onStore?: (next: IMetaballFrontier) => void;
    readonly onTileEvaluated?: (tx: number, ty: number, tz: number) => void;
  }
}
