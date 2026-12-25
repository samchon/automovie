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

  readonly relativeError?: number;
}
