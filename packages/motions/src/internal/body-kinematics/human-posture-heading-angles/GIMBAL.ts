/**
 * The horizontal length of the forward axis below which the pitch is read as a
 * quarter turn. Above it the yaw's atan2 of two components of this size keeps
 * its error below the components' rounding (about 1e-16) over their length,
 * 1e-9 radians; below it the gimbal branch's error is at most this length in
 * radians.
 */
export const GIMBAL: number = 1e-7;
