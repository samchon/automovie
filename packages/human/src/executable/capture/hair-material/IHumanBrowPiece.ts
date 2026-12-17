import type * as THREE from "three";

/** One drawn region, including any duplicates of vertices on a region boundary. */
export interface IHumanBrowPiece {
  readonly attribute: THREE.BufferAttribute;
  readonly original: Float32Array;
  readonly source: Int32Array | undefined;
  readonly base: THREE.Color;
  painted?: Float32Array;
}
