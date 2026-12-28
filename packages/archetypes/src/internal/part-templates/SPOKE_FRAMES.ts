const HALF_ROOT_THREE: number = Math.sqrt(0.75);
const SIN_22_5: number = Math.sqrt((1 - Math.SQRT1_2) / 2);
const COS_22_5: number = Math.sqrt((1 + Math.SQRT1_2) / 2);

/**
 * Exact right-handed unit quaternions about `+Y` for 4, 6 or 8 equally spaced radial spokes.
 *
 * Uses only exact algebraic square roots (`Math.SQRT1_2`, `Math.sqrt`) without platform-dependent
 * host trigonometry.
 */
export const SPOKE_FRAMES: Readonly<
  Record<4 | 6 | 8, readonly (readonly [number, number, number, number])[]>
> = {
  4: [
    [0, 0, 0, 1],
    [0, Math.SQRT1_2, 0, Math.SQRT1_2],
    [0, 1, 0, 0],
    [0, -Math.SQRT1_2, 0, Math.SQRT1_2],
  ],
  6: [
    [0, 0, 0, 1],
    [0, 0.5, 0, HALF_ROOT_THREE],
    [0, HALF_ROOT_THREE, 0, 0.5],
    [0, 1, 0, 0],
    [0, HALF_ROOT_THREE, 0, -0.5],
    [0, 0.5, 0, -HALF_ROOT_THREE],
  ],
  8: [
    [0, 0, 0, 1],
    [0, SIN_22_5, 0, COS_22_5],
    [0, Math.SQRT1_2, 0, Math.SQRT1_2],
    [0, COS_22_5, 0, SIN_22_5],
    [0, 1, 0, 0],
    [0, COS_22_5, 0, -SIN_22_5],
    [0, Math.SQRT1_2, 0, -Math.SQRT1_2],
    [0, SIN_22_5, 0, -COS_22_5],
  ],
};
