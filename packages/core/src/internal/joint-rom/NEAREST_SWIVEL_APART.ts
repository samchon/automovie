/*
 * How far either side of a twist breakpoint a candidate stands, degrees: far
 * above the rounding of the closed form at a swivel, far below the swivel's
 * resolution (`hingedArmSwivel.RESOLUTION`), so the side of the breakpoint is
 * decided and the place is the breakpoint's.
 */
export const NEAREST_SWIVEL_APART: number = 1e-6;
