import type { ISkinRestSphere } from "./ISkinRestSphere";

/** Inputs for evaluating a joint-only posed culling sphere in pure geometry. */
export interface ISkinEnvelopeInput {
  readonly paletteMethod: "dual-quaternion" | "linear";
  readonly palette: Float64Array;
  readonly usedJoints: Int32Array;
  readonly restSphere: ISkinRestSphere;
  readonly morphMargin?: number;
  readonly jointStride?: number;

  /** The joints that one vertex blends, two by two in a row. Absent, every two of the used joints. */
  readonly pairs?: Int32Array;

  /** The most joints that one vertex blends. Absent, all used joints. */
  readonly widest?: number;

  /**
   * Rounding of the reader's own blend relative to its largest coordinate, where the blended
   * rotation has the length one. The envelope enlarges it for shorter ones. Zero leaves the sphere
   * exact up to rounding. Absent, the reader blends in binary64. A reader in another precision, such
   * as a shader, states its own.
   */
  readonly relativeError?: number;
}
