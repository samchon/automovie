/**
 * Greatest distance of the length of a direction or a rotation from 1.
 *
 * The contract of a rigid transform states it for rotations. A direction with this error
 * moves a point at a lever of 2 m by 0.002 mm.
 */
export const UNIT_TOLERANCE: number = 1e-6;
