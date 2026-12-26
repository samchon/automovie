import type { ITimed } from "../leg-solving/ITimed";
import { rootSections } from "./rootSections";

/**
 * Tell once for all later readers what gives the root of each body its place.
 *
 * Another form of the staging that is made from the answer counts for itself again, until it is prepared as well.
 */
export function prepareRoots(timed: ITimed): ITimed {
  const { staging, schedule, holders, ways, roots } = timed;
  const sections: ReturnType<typeof rootSections> = rootSections(timed, true);
  return sections === roots?.sections
    ? timed
    : { ...timed, roots: { staging, schedule, holders, ways, sections } };
}
