import type { IAutoMovieFurnishingLayout } from "@automovie/interface";

import { FURNISH_ROOM_DEFAULT_AISLE } from "./FURNISH_ROOM_DEFAULT_AISLE";

/** The width between groups and at the room's sides that a layout states. */
export function furnishingAisle(layout: IAutoMovieFurnishingLayout): number {
  return layout.aisle ?? FURNISH_ROOM_DEFAULT_AISLE;
}
