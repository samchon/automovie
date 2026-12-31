import type { ISkinMiss } from "./ISkinMiss";
import type { prepareSkinNormalSupport } from "./prepareSkinNormalSupport";

/** Model-wide topology and one reconstruction workspace per instance. */
export interface IPreparedSkinStrain {
  /** First render vertex for every physical point. */
  readonly vertex: Int32Array;
  /** Render vertices that can receive a strain shift, in source order. */
  readonly shifted: Int32Array;
  /** Attribute copies that receive a shift without their own solve row. */
  readonly copies: Int32Array;
  /**
   * Each call answers what the surface does not meet, or `undefined` where it meets all.
   * `offsets` are what the pose's correctives added to the rest shape before the blend.
   */
  instantiate(): (
    positions: Float64Array,
    read: (vertices: Int32Array, out: Float64Array, slots: Int32Array) => void,
    offsets?: Float64Array,
  ) => ISkinMiss | undefined;
  /** Independent normal readers over the same incidence and strain rows. */
  readonly normals: ReturnType<typeof prepareSkinNormalSupport>;
  /** Physical indices for all faces, including the rigid boundaries. */
  readonly faces: Int32Array;
}
