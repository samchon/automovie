/*
 * Frames within this distance below a whole frame count as that frame: far
 * above the rounding of `f / fps × fps` in double precision and far below any
 * shutter sample's offset.
 */
export const SOUND_FRAME_TOLERANCE: number = 1e-6;
