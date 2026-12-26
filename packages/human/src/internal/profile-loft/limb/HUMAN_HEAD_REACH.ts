import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * How the root of the head and the upper end of the trunk lie in each other, in the trunk's
 * bones, of which 3 is the joint at the root of the neck. The lengths are shares of the radius of a
 * neck without spare fat, whose `half` measures their join. The outline's `near` and the dive of the trunk grow with the fat.
 *
 * Each end is buried two radii of their join deep, which `HUMAN_SKIN_ASSEMBLY` has at 0.3569
 * of that radius. A shallower end would stand in the round of the join as a step.
 */
export const HUMAN_HEAD_REACH: Pick<IHumanLimbForm.IReach, "depth"> & {
  /** The head's skin takes the outline of the neck where it lies nearer than this. The floor under the chin does not. */
  readonly near: number;
  /** From the neck's own section on, the head leaves the outline of the neck over this way, and the trunk dives to its depth. */
  readonly over: number;
  /**
   * End of the trunk. It lies at the atlas, as far above the middle of the neck as the root of the neck lies below it. There the skull
   * covers it on all sides, and it is above the crease under the jaw however low a heavy chin hangs.
   */
  readonly end: number;
} = { depth: 0.75, near: 0.6, over: 0.598, end: 5 };
