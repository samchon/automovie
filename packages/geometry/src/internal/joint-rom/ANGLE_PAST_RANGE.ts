/**
 * Degrees by which a joint's angle may pass its range and still count as within it, 0.001 radians.
 *
 * It is the accuracy to which a pose is solved for every rig. What judges a pose asks for no more.
 */
export const ANGLE_PAST_RANGE: number = (0.001 * 180) / Math.PI;
