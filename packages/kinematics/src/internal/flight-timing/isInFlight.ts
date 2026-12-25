import type { ITimed } from "../leg-solving/ITimed";
import { rootSections } from "../root-carrying/rootSections";

/** Whether nothing touches, holds or leads a body just before a second, so that only its momentum turns it. */
export function isInFlight(
  timed: ITimed,
  body: number,
  second: number,
): boolean {
  const { staging, schedule: { phases }, holders } = timed;
  if (staging.bodies[body]!.fixed) return false;
  const isBefore = (
    { start, end }: { readonly start: number; readonly end: number },
  ): boolean => start < second &&
    second <= end;
  return (
    holders.some((one) => one.body === body && isBefore(phases[one.phase]!.interval) && one.holder === -1 && one.relations.length === 0) &&
    rootSections(timed, true).some((one) => one.body === body && isBefore(one.interval) && one.by === "rest")
  );
}
