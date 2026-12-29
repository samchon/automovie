/**
 * Exact unit quaternions `[x, y, z, w]` for cardinal right-handed orientations
 * (`+Y` up, `+Z` forward, `+X` left).
 *
 * Uses `Math.SQRT1_2` (`sqrt(1/2)`), which is IEEE-754 exact.
 */
export const SPACE_QUATERNIONS = {
  /** Identity orientation (`+Y` up, `+Z` forward, `+X` left). */
  IDENTITY: [0, 0, 0, 1] as readonly [number, number, number, number],
  /** +90 degree turn about `+Y` (`+Z` maps to `+X`). */
  Y_POS_90: [0, Math.SQRT1_2, 0, Math.SQRT1_2] as readonly [
    number,
    number,
    number,
    number,
  ],
  /** -90 degree turn about `+Y` (`+Z` maps to `-X`). */
  Y_NEG_90: [0, -Math.SQRT1_2, 0, Math.SQRT1_2] as readonly [
    number,
    number,
    number,
    number,
  ],
  /** 180 degree turn about `+Y` (`+Z` maps to `-Z`). */
  Y_180: [0, 1, 0, 0] as readonly [number, number, number, number],
  /** -90 degree turn about `+Z` (maps port `+Y` axis to `+X`, rolling forward along `+Z`). */
  Y_TO_POS_X: [0, 0, -Math.SQRT1_2, Math.SQRT1_2] as readonly [
    number,
    number,
    number,
    number,
  ],
  /** +90 degree turn about `+Z` (maps port `+Y` axis to `-X`). */
  Y_TO_NEG_X: [0, 0, Math.SQRT1_2, Math.SQRT1_2] as readonly [
    number,
    number,
    number,
    number,
  ],
  /** +90 degree turn about `+X` (maps port `+Y` normal to `+Z`). */
  Y_TO_POS_Z: [Math.SQRT1_2, 0, 0, Math.SQRT1_2] as readonly [
    number,
    number,
    number,
    number,
  ],
  /** -90 degree turn about `+X` (maps port `+Y` normal to `-Z`). */
  Y_TO_NEG_Z: [-Math.SQRT1_2, 0, 0, Math.SQRT1_2] as readonly [
    number,
    number,
    number,
    number,
  ],
} as const;
