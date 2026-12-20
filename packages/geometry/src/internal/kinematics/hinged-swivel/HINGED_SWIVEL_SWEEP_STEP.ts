/**
 * Swivel resolution of the hinged arm's candidate sweep, in degrees.
 *
 * Every candidate lands the effector on the same point, so the step decides
 * only which of the equally exact poses is chosen, never how close the hand
 * gets. One degree gives 360 candidates per bend branch.
 */
export const HINGED_SWIVEL_SWEEP_STEP: number = 1;
