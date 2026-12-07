import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IFloorSeatSIDEEntryItem } from "./IFloorSeatSIDEEntryItem";

/**
 * Side sitting, by leg: both ankles to the right, the left one ahead of the
 * right hip and the right one out beside it, both knees ahead and to the
 * left, low (provisional).
 */
export const FLOOR_SEAT_SIDE: Readonly<
  Record<AutoMovieHumanSide, IFloorSeatSIDEEntryItem>
> = {
  left: {
    ankle: { left: -0.3, up: 0, ahead: 0.4 },
    knee: { left: 1.2, up: 0.1, ahead: 0.8 },
  },
  right: {
    ankle: { left: -0.9, up: 0, ahead: -0.1 },
    knee: { left: 0.4, up: 0.1, ahead: 1 },
  },
};
