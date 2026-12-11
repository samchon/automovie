import type { IAutoMovieFurnishingLayout } from "@automovie/interface";

import type { IFurnishRoomInvalidArea } from "./IFurnishRoomInvalidArea";
import type { IFurnishRoomOverrideEntry } from "./IFurnishRoomOverrideEntry";
import type { IFurnishingRectRect } from "./IFurnishingRectRect";

/** Room geometry shared across placements of the same furnishing module. */
export interface IPreparedFurnishRoomLayout {
  width: number;
  depth: number;
  aisle: number;
  invalidDimensions: boolean;
  room: IFurnishingRectRect;
  keepClear: ReadonlyMap<string, IFurnishingRectRect>;
  invalidArea: IFurnishRoomInvalidArea | undefined;
  overrides: IAutoMovieFurnishingLayout["overrides"];
  overrideEntries: readonly IFurnishRoomOverrideEntry[];
}
