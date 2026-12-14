/*
 * How far a plane normal's off-axis components may reach and still face one
 * axis: float noise in a hand-written or transformed unit normal, far below
 * anything a reader would call a chamfer.
 */
export const PLANE_AXIS_EPSILON: number = 1e-9;
