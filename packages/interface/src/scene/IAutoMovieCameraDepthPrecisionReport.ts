/**
 * Addressed deterministic depth-precision result for one realized camera time.
 *
 * Every operand is echoed as given, an invalid value included; an operand is
 * null only when its camera or required subjects were absent. Measurement
 * fields remain null until the clip, required range, capability, and threshold
 * are all valid and the required range is inside the clip range.
 */
export interface IAutoMovieCameraDepthPrecisionReport {
  /** Scene camera identity evaluated. */
  camera: string;

  /** Shot-local sample time. */
  time: number;

  /** Exact metric identity. */
  metric: "maximum-adjacent-depth-step";

  /** Unit of clip, required-range, threshold, and measurement values. */
  unit: "meters";

  /**
   * Positive near clip distance, or the invalid value observed; null without a
   * camera.
   */
  near: number | null;

  /**
   * Ordered far clip distance, or the invalid value observed; null without a
   * camera.
   */
  far: number | null;

  /**
   * Nearest required camera-space depth; invalid values are echoed, and null
   * means no required subject resolved.
   */
  requiredNear: number | null;

  /**
   * Farthest required camera-space depth; invalid values are echoed, and null
   * means no required subject resolved.
   */
  requiredFar: number | null;

  /** Authored minimum depth bits, or null without a camera. */
  minimumDepthBits: number | null;

  /** Authored accepted adjacent step, or null without a camera. */
  maximumStepMeters: number | null;

  /** Lower fixed-point code of the measured far-end cell. */
  lowerCode: number | null;

  /** Upper fixed-point code of the measured far-end cell. */
  upperCode: number | null;

  /** Measured adjacent eye-space step in metres. */
  measuredStepMeters: number | null;

  /** Closed outcome classification. */
  status:
    | "satisfied"
    | "outside-clipping-range"
    | "insufficient-precision"
    | "invalid";

  /** Whether every input and the measured precision meet the declaration. */
  passed: boolean;
}
