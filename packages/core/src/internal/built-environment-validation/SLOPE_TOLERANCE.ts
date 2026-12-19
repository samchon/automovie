/*
 * Largest disagreement, in radians, between a stated slope and its route. Its
 * source is not found yet: searched simox `f25ad51` (whose 1e-6 rad slack in
 * `ChainedGrasp::VirtualJoint::isLimitless` compares a joint range with a full
 * turn, not two slopes), pascalorg/editor `d1a23f1` stair sizing (1e-6 m rise
 * convergence) and its `spatial/usage-field/stairs.ts` (1e-9 slope
 * coefficients).
 */
export const SLOPE_TOLERANCE: number = 1e-6;
