import type { IGltfGeometry } from "./IGltfGeometry";

/** A surface of the file and the nodes that move it. */
export interface IGltfDrawn {
  /** Node that holds the mesh. */
  readonly node: number;

  /** Streams of the mesh. */
  readonly geometry: IGltfGeometry;

  /** Palette of a skinned surface. Absent, its own node carries the surface. */
  readonly skin?: {
    /** Joint nodes in palette order. */
    readonly joints: readonly number[];

    /** Column-major matrices from the mesh to each joint, one after another. */
    readonly inverse: Float32Array;
  };
}
