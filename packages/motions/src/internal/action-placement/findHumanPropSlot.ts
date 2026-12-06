import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** The declaration-order slot of a prop, or -1 when absent. */
export function findHumanPropSlot(
  self: Pick<IHumanPerformanceState, "index">,
  subject: string,
): number {
  return self.index.props.get(subject) ?? -1;
}
