/**
 * Turns of a site by the way its `+Y` looks and the way its `+X` runs.
 *
 * The turns that `PART_FRAMES` already names are not repeated here.
 */
export const SITE_FRAMES: Readonly<
  Record<
    | "OUT_POS_Y_ALONG_POS_Z"
    | "OUT_NEG_Y_ALONG_POS_Z"
    | "OUT_POS_Z_ALONG_POS_Y"
    | "OUT_NEG_Z_ALONG_POS_Y"
    | "OUT_POS_X_ALONG_POS_Y"
    | "OUT_NEG_X_ALONG_POS_Y",
    readonly [number, number, number, number]
  >
> = {
  OUT_POS_Y_ALONG_POS_Z: [0, -Math.SQRT1_2, 0, Math.SQRT1_2],
  OUT_NEG_Y_ALONG_POS_Z: [Math.SQRT1_2, 0, Math.SQRT1_2, 0],
  OUT_POS_Z_ALONG_POS_Y: [0.5, 0.5, 0.5, 0.5],
  OUT_NEG_Z_ALONG_POS_Y: [-0.5, -0.5, 0.5, 0.5],
  OUT_POS_X_ALONG_POS_Y: [Math.SQRT1_2, Math.SQRT1_2, 0, 0],
  OUT_NEG_X_ALONG_POS_Y: [0, 0, Math.SQRT1_2, Math.SQRT1_2],
};
