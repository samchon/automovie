/*
 * Each foot's schedule in a walk's footstep plan (`walkSteps`): from its
 * footfalls, the stance it holds before its first toe-off, the swing between a
 * toe-off and the next heel strike, and the stance on each footprint after it,
 * the rockers of each stance being `walkFoot`'s.
 */

/**
 * The toe-off pitch of a straight step, degrees toes-down: the toes' joints
 * are extended about 55° at the end of pre-swing, the toes still flat on the
 * floor and the knee 40° bent (Perry and Burnfield). A shallower foot leaves
 * the ankle behind the advancing hip, so the trailing knee straightens
 * through pre-swing where it bends.
 */
export const WALK_STEP_FOOT_PUSH: number = 55;
