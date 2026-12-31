import type { ITimed } from "../leg-solving/ITimed";
import { rootSections } from "./rootSections";

/**
 * Tell once for all later readers what gives the root of each body its place.
 *
 * @param settled Only after placing rests in the previous staging. These
 *   relation numbers cover every site turn and numeric hold that changed.
 */
export function prepareRoots(timed: ITimed, settled?: readonly number[]): ITimed {
  const { staging, schedule, holders, ways, roots } = timed;
  if (roots?.staging === staging && roots.schedule === schedule &&
      roots.holders === holders && roots.ways === ways) return timed;
  if (settled && roots) {
    const sections = rootSections.afterRest(timed, settled);
    if (sections) return { ...timed, roots: { ...roots, staging, sections } };
  }
  const slots = schedule.phases.length === 1 && !ways.length
    ? new Map<number, { index: number; held: ITimed["holders"][number] }>() : undefined;
  const sections = rootSections(timed, true, slots);
  return { ...timed, roots: { staging, schedule, holders, ways, sections, ...(slots?.size ? { slots } : {}) } };
}
