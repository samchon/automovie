import type * as THREE from "three";

/** One drawn colour buffer, including duplicates of vertices on a region boundary. */
export interface IHumanSkinPiece {
  readonly attribute: THREE.BufferAttribute;
  /** Borrowed template array, possibly a prepared skin view. Never written. */
  readonly original: Float32Array;
  /** Drawn vertex to prepared vertex, or undefined for the identity. */
  readonly source: Int32Array | undefined;
  /** This layer's own copy, reused across applications. */
  painted?: Float32Array;
}
