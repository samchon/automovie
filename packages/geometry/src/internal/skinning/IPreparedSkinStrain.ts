import type { ISkinMiss } from "./ISkinMiss";

/** Model-wide topology and one reconstruction workspace per instance. */
export interface IPreparedSkinStrain {
  /** First render vertex for every physical point. */
  readonly vertex: Int32Array;
  /** Each call answers what the surface does not meet, or `undefined` where it meets all. */
  instantiate(): (
    positions: Float64Array,
    read: (vertices: Int32Array, out: Float64Array, slots: Int32Array) => void,
  ) => ISkinMiss | undefined;
  /** Physical indices for all faces, including the rigid boundaries. */
  readonly faces: Int32Array;
}
