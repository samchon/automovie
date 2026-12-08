import type { AtmItem } from "./AtmItem";
import type { IAtmItem } from "./IAtmItem";

/**
 * An ATM's fascia items, from NCR's guide: each one's height from the base and
 * depth from the shelf's front (pp. 14-15), and its distance on the front
 * elevation and clock position from the No. 5 key (pp. 17-18), in millimetres
 * and hours; the key itself is the origin, at no distance.
 */
export const ATM_ITEMS: Readonly<Record<AtmItem, Readonly<IAtmItem>>> = {
  key5: { height: 786, depth: 89, distance: 0, clock: 0 },
  cardReader: { height: 1039, depth: 152, distance: 388, clock: 2 },
  cash: { height: 822, depth: 152, distance: 152, clock: 9 },
  receipt: { height: 1154, depth: 170, distance: 472, clock: 1 },
};
