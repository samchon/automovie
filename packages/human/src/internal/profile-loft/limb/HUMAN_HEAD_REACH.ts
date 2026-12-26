import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * How the root of the head and the upper end of the trunk lie in each other, in the trunk's
 * bones, of which 3 is the joint at the root of the neck. The lengths are shares of the neck's
 * mean radius.
 *
 * Each end is buried two radii of their join deep, which `HUMAN_SKIN_ASSEMBLY` has at 0.3569
 * of the neck's half breadth. A shallower end would stand in the round of the join as a step.
 */
export const HUMAN_HEAD_REACH: Pick<IHumanLimbForm.IReach, "from" | "depth"> & {
  /** The head's skin takes the outline of the neck where it lies nearer than this. The floor under the chin does not. */
  readonly near: number;
} = { from: 2.83, depth: 0.75, near: 0.6 };
