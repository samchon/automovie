import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * How the root of the head lies in the trunk's skin, in the trunk's bones, of which 3 is
 * the joint at the root of the neck. The lengths are shares of the neck's mean radius.
 *
 * The head leaves that skin where the trunk's own upper end dives, so its band is the trunk's.
 */
export const HUMAN_HEAD_REACH: Pick<IHumanLimbForm.IReach, "from" | "root" | "depth"> & { readonly near: number } = {
  from: 2.83, root: 3.13, depth: 0.48, near: 0.30,
};
