/**
 * The slack a clearance miss has before the path is refused, millimetres, over
 * the solver's own `HUMAN_ARM_TRAJECTORY_TOLERANCE`: none, so a probe is
 * admitted and refused against its allowance, `HUMAN_ARM_TRAJECTORY_DEPTH`,
 * read on every probe the audit reads at every frame of the trajectory.
 */
export const HUMAN_ARM_TRAJECTORY_SKIN: number = 0;
