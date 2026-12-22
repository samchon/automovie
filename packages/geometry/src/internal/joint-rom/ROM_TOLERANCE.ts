/**
 * Degrees that a joint may be past its range, a thousandth of a radian.
 *
 * @reference Unreal Engine 5.8, `Chaos/PBDRigidsSolver.cpp`: the deadband of an angular joint limit.
 */
export const ROM_TOLERANCE: number = 0.18 / Math.PI;
