/**
 * Power-iteration steps for a foot's principal axis: a cap, not a tolerance,
 * since the capsule's radius is measured about whichever axis it ends on and
 * so bounds the probes either way; fifty steps shrink the off-axis share by
 * the eigenvalue ratio to the fiftieth power.
 */
export const WALK_LEG_CAPSULES_POWER_STEPS: number = 50;
