/*
 * An arm's whole action planned as one trajectory (`HumanArmTrajectory`): its
 * reach from rest, its hold on the goal's site and its return, read off the
 * posture so far and solved once, alone or with the other arm of the same
 * span.
 */

/**
 * The group of a plan whose solve refused (`within`).
 */
export interface IHumanArmPlannedRefusal {
  /**
   * The refusing group's handover key (`IWarm`'s key with its ordinal);
   * absent until a group of the plan refuses.
   */
  group?: string;

  /**
   * What that group's solve threw.
   */
  error?: unknown;
}
