/*
 * Largest disagreement, in radians, between a stated slope and its route: the
 * angular slack `ChainedGrasp::VirtualJoint::isLimitless` of simox `f25ad51`
 * (`VirtualRobot/Grasping/ChainedGrasp.cpp`, LGPL-2.1) allows between two angles
 * it calls equal.
 */
export const SLOPE_TOLERANCE: number = 1e-6;
