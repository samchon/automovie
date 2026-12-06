import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** The declaration-order slot of a performer, or -1 when absent. */
export function findHumanPersonSlot(
  self: Pick<IHumanPerformanceState, "index">,
  subject: string,
): number {
  return self.index.people.get(subject) ?? -1;
}
