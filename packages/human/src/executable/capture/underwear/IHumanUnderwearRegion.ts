import type * as THREE from "three";

/** A wearer draw region and its binding to the original skin rows. */
export interface IHumanUnderwearRegion {
  readonly part: THREE.SkinnedMesh;
  /** Absent only when local and source vertex indices coincide. */
  readonly source: Int32Array | undefined;
  /** First copies hold their source row. A later copy holds its bitwise complement. */
  readonly order: Int32Array;
  /** Local corners at binding, or null when the rows themselves form triangles. */
  readonly corners: THREE.TypedArray | null;
}
