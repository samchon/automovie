import type { ISkinMiss } from "./ISkinMiss";

/** Model-wide topology and one reconstruction workspace per instance. */
export interface IPreparedSkinStrain {
  /** First render vertex for every physical point. */
  readonly vertex: Int32Array;
  /**
   * Each call answers what the surface does not meet, or `undefined` where it meets all.
   * `offsets` are what the pose's correctives added to the rest shape before the blend.
   */
  instantiate(): (
    positions: Float64Array,
    read: (vertices: Int32Array, out: Float64Array, slots: Int32Array) => void,
    offsets?: Float64Array,
  ) => ISkinMiss | undefined;
  /** Physical indices for all faces, including the rigid boundaries. */
  readonly faces: Int32Array;
}
