import type * as THREE from "three";

/** A wearer draw region and its binding to the original skin rows. */
export interface IHumanUnderwearRegion {
  readonly part: THREE.SkinnedMesh;
  /** Absent only when local and source vertex indices coincide. */
  readonly source: Int32Array | undefined;
  readonly count: number;
}
