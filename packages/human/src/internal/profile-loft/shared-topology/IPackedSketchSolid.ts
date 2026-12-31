import type { IHumanSkinSketch } from "../IHumanSkinSketch";

/**
 * Compact flat-array representation of a closed loft sketch (`nose`, `noseWing`, `columella`,
 * `*Nail`) for signed distance queries and local smooth-union projection.
 */
export interface IPackedSketchSolid {
  /** Keep the full drawing for joins even when only a slab is indexed. */
  readonly sketch: IHumanSkinSketch;
  readonly mirrorX: boolean;
  readonly owner: number;
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  readonly z0: number;
  readonly z1: number;
  /** Heap-ordered bounding boxes, with the leaves in triangle emission order. */
  readonly bounds: Float64Array;
  readonly firstLeaf: number;
  readonly triangleCount: number;
  /** Original grid coordinates, including rows with collapsed triangles. */
  readonly vx: Float64Array;
  readonly vy: Float64Array;
  readonly vz: Float64Array;
  readonly gridRows: number;
  readonly gridCols: number;
  /** Per-triangle `a` vertex, `e1 = b - a`, `e2 = c - a`, unit outward normal `n` (stride 3). */
  readonly ax: Float64Array;
  readonly ay: Float64Array;
  readonly az: Float64Array;
  readonly e1x: Float64Array;
  readonly e1y: Float64Array;
  readonly e1z: Float64Array;
  readonly e2x: Float64Array;
  readonly e2y: Float64Array;
  readonly e2z: Float64Array;
  readonly nx: Float64Array;
  readonly ny: Float64Array;
  readonly nz: Float64Array;
  /** Mean station & share per triangle for exact chart attribution. */
  readonly triStation: Float64Array;
  readonly triShare: Float64Array;
}
