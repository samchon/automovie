/*
 * Slack, in radians, on a full turn: `ChainedGrasp::VirtualJoint::isLimitless`
 * of simox `f25ad51` (`VirtualRobot/Grasping/ChainedGrasp.cpp`, LGPL-2.1) reads
 * a revolute range within `0.000001` of `2 * M_PI` as a full turn.
 */
export const FULL_TURN_EPSILON: number = 1e-6;
