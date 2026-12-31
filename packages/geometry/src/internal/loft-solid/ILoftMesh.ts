import type { ILoftContourAccounting } from "./ILoftContourAccounting";
import type { ILoftFaceBound } from "./ILoftFaceBound";

/** Closed triangle mesh of a composition. */
export interface ILoftMesh {
  readonly positions: Float64Array;
  readonly normals: Float64Array;
  readonly indices: Uint32Array;
  /** Part that shapes each vertex most, as an index into `parts`. */
  readonly owners: Int32Array;
  /** Sketch number along that part and share around it, per vertex. */
  readonly charts: Float64Array;
  /**
   * Vertex opposite each one across the mirror, or null where the mesh was not
   * cut as a half and its reflection.
   */
  readonly partners: Uint32Array | null;
  /** Names of the parts, one for every place at which a part stands. */
  readonly parts: readonly string[];
  /**
   * Faces that lie turned over against the surface, and the place of the first
   * of them. The mesh is drawn with them.
   */
  readonly turned: {
    readonly count: number;
    readonly at: readonly [number, number, number] | null;
  };
  /**
   * Closed pieces below a cell, and pockets sealed inside of a body that no cell
   * resolves, and a place on the first of them. The mesh has no faces there.
   */
  readonly crumbs: {
    readonly count: number;
    readonly at: readonly [number, number, number] | null;
  };
  /** Distance of the faces from the surface, where the caller states a tolerance for it. */
  readonly faces?: ILoftFaceBound;
  /** General clear-run bypass and restart accounting from the contour pass. */
  readonly contour?: ILoftContourAccounting;
}
