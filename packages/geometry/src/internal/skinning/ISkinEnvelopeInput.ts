import type { ISkinRestSphere } from "./ISkinRestSphere";

/** Inputs for evaluating a joint-only posed culling sphere in pure geometry. */
export interface ISkinEnvelopeInput {
  readonly paletteMethod: "dual-quaternion" | "linear";
  readonly palette: Float64Array;
  readonly stretch: Float64Array | null;
  readonly usedJoints: Int32Array;
  readonly restSphere: ISkinRestSphere;
  readonly morphMargin?: number;
  readonly jointStride?: number;
  readonly stretchStride?: number;
  readonly minimumAlignment?: number;
  readonly relativeError?: number;
}
