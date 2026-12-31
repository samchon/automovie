/**
 * Exact right-handed unit quaternions mapping local `+Y` to cardinal directions
 * and site axes for sport-equipment templates.
 */
export const SPORT_FRAMES = {
  IDENTITY: [0, 0, 0, 1] as const,
  /** Maps local `+X -> +Z`, `+Y -> +X`, `+Z -> +Y`. */
  Y_TO_POS_X: [-0.5, -0.5, -0.5, 0.5] as const,
  /** Maps local `+X -> +Z`, `+Y -> -X`, `+Z -> -Y`. */
  Y_TO_NEG_X: [0.5, -0.5, 0.5, 0.5] as const,
  /** Maps local `+X -> -Y`, `+Y -> +X`, `+Z -> +Z` (-90 deg about +Z). */
  Y_TO_POS_X_ROLL: [0, 0, -Math.SQRT1_2, Math.SQRT1_2] as const,
  /** Maps local `+X -> +X`, `+Y -> -Y`, `+Z -> -Z` (180 deg about +X). */
  Y_TO_NEG_Y: [1, 0, 0, 0] as const,
  /** Maps local `+X -> +X`, `+Y -> +Z`, `+Z -> -Y` (+90 deg about +X). */
  Y_TO_POS_Z: [Math.SQRT1_2, 0, 0, Math.SQRT1_2] as const,
  /** Maps local `+X -> +X`, `+Y -> -Z`, `+Z -> +Y` (-90 deg about +X). */
  Y_TO_NEG_Z: [-Math.SQRT1_2, 0, 0, Math.SQRT1_2] as const,
  /** Maps local `+X -> -X`, `+Y -> +Y`, `+Z -> -Z` (180 deg about +Y). */
  TURN_180_Y: [0, 1, 0, 0] as const,
  /** Local `+Y` out to `+Y`, `+X` along `+Z` (-90 deg about +Y). */
  OUT_POS_Y_ALONG_POS_Z: [0, -Math.SQRT1_2, 0, Math.SQRT1_2] as const,
  /** Local `+Y` out to `-Y`, `+X` along `+Z`. */
  OUT_NEG_Y_ALONG_POS_Z: [Math.SQRT1_2, 0, Math.SQRT1_2, 0] as const,
  /** Local `+Y` out to `+Z`, `+X` along `+Y`. */
  OUT_POS_Z_ALONG_POS_Y: [0.5, 0.5, 0.5, 0.5] as const,
  /** Local `+Y` out to `-Z`, `+X` along `+Y`. */
  OUT_NEG_Z_ALONG_POS_Y: [-0.5, -0.5, 0.5, 0.5] as const,
} as const;
