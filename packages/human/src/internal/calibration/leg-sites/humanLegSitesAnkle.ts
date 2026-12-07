import { HUMAN_LEG_SITES_ANKLE_ON_MALLEOLUS } from "./HUMAN_LEG_SITES_ANKLE_ON_MALLEOLUS";

/**
 * The ankle's least girth's height.
 *
 * @param malleolus Lateral malleolus height, mm.
 * @returns The least girth's level above the floor, mm.
 */
export function humanLegSitesAnkle(malleolus: number): number {
  return HUMAN_LEG_SITES_ANKLE_ON_MALLEOLUS * malleolus;
}
