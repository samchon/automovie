/**
 * Exact right-handed unit quaternions mapping port `+Y` to cardinal model axes.
 */
export const PART_FRAMES: Readonly<{
  readonly IDENTITY: readonly [number, number, number, number];
  readonly Y_TO_POS_X: readonly [number, number, number, number];
  readonly Y_TO_NEG_X: readonly [number, number, number, number];
  readonly Y_TO_POS_X_ROLL: readonly [number, number, number, number];
  readonly Y_TO_NEG_X_ROLL: readonly [number, number, number, number];
  readonly Y_TO_NEG_Y: readonly [number, number, number, number];
  readonly Y_TO_POS_Z: readonly [number, number, number, number];
  readonly Y_TO_NEG_Z: readonly [number, number, number, number];
  readonly TURN_180_Y: readonly [number, number, number, number];
}> = {
  IDENTITY: [0, 0, 0, 1],
  // Maps local +X -> +Z, +Y -> +X, +Z -> +Y (120 deg about (-1, -1, -1)).
  Y_TO_POS_X: [-0.5, -0.5, -0.5, 0.5],
  // Maps local +X -> +Z, +Y -> -X, +Z -> -Y (120 deg about (1, -1, 1)).
  Y_TO_NEG_X: [0.5, -0.5, 0.5, 0.5],
  // Maps local +X -> -Y, +Y -> +X, +Z -> +Z (-90 deg about +Z).
  Y_TO_POS_X_ROLL: [0, 0, -Math.SQRT1_2, Math.SQRT1_2],
  // Maps local +X -> +Y, +Y -> -X, +Z -> +Z (+90 deg about +Z).
  Y_TO_NEG_X_ROLL: [0, 0, Math.SQRT1_2, Math.SQRT1_2],
  // Maps local +X -> +X, +Y -> -Y, +Z -> -Z (180 deg about +X).
  Y_TO_NEG_Y: [1, 0, 0, 0],
  // Maps local +X -> +X, +Y -> +Z, +Z -> -Y (+90 deg about +X).
  Y_TO_POS_Z: [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
  // Maps local +X -> +X, +Y -> -Z, +Z -> +Y (-90 deg about +X).
  Y_TO_NEG_Z: [-Math.SQRT1_2, 0, 0, Math.SQRT1_2],
  // Maps local +X -> -X, +Y -> +Y, +Z -> -Z (180 deg about +Y).
  TURN_180_Y: [0, 1, 0, 0],
};
