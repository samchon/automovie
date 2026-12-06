import { HORSE_JENSEN_MEANS } from "../quadruped-anatomy/HORSE_JENSEN_MEANS";

/**
 * An equid's mass from its height at the withers and its heart girth, where no
 * mass was read with its size: the warmbloods' mean mass scaled by the girth's
 * ratio squared times the height's.
 */
export function massEquineArchetype(withers: number, girth: number): number {
  return (
    HORSE_JENSEN_MEANS.mass *
    (girth / HORSE_JENSEN_MEANS.girth) ** 2 *
    (withers / HORSE_JENSEN_MEANS.withers)
  );
}
