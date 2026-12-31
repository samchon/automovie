import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IRootSection } from "../root-carrying/IRootSection";
import { findOpenRoots } from "./findOpenRoots";
import { prepareRootSettlement } from "./prepareRootSettlement";

/**
 * The times in which the root of a body moves as its mass does, in order of time.
 *
 * These are all times in which nothing gives its root a place, but those whose way goals settle
 * from end to end, with a stated place wherever the contacts change. The mass is found over all of such a time at once, because what comes later
 * decides how it sets off.
 *
 * @param sections Root sections of this plan with the declared bases applied.
 */
export function findLed(
  timed: ITimed,
  sections?: readonly IRootSection[],
): readonly IMovement.ILed[] {
  const open = findOpenRoots(timed, sections);
  if (!open.length) return open;
  const settled = prepareRootSettlement(timed);
  return settled.partition(open).filter(({ body, interval }) => !settled(body, interval));
}
