/**
 * The sine of the elbow's bend below which the bind arm counts as straight
 * and has no elbow plane: one degree, far under any carrying or flexion angle
 * a bind is built with, and far over the rounding of unit directions.
 */
export const HUMAN_NEUTRAL_SHOULDER_STRAIGHT: number = Math.sin(Math.PI / 180);
