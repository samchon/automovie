import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IFloorSeatCROSSEDEntryItem } from "./IFloorSeatCROSSEDEntryItem";

/**
 * Tailor sitting, by leg: each ankle on the floor past the other hip, the
 * left shank in front of the right, each knee out, ahead and a little up
 * (provisional).
 */
export const FLOOR_SEAT_CROSSED: Readonly<
  Record<AutoMovieHumanSide, IFloorSeatCROSSEDEntryItem>
> = {
  left: {
    ankle: { left: -0.55, up: 0, ahead: 0.45 },
    knee: { left: 1.1, up: 0.35, ahead: 0.9 },
  },
  right: {
    ankle: { left: 0.55, up: 0, ahead: 0.25 },
    knee: { left: -1.1, up: 0.35, ahead: 0.9 },
  },
};
