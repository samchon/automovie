import type {
  IAutoMovieFurnishingLayout,
  IAutoMovieFurnishingOverride,
  IAutoMovieFurnishingRectangle,
} from "@automovie/interface";

import type { IFurnishingRectRect } from "./IFurnishingRectRect";

/** Room geometry shared across placements of the same furnishing module. */
export interface IPreparedFurnishRoomLayout {
  width: number;
  depth: number;
  aisle: number;
  invalidDimensions: boolean;
  room: IFurnishingRectRect;
  keepClear: ReadonlyMap<string, IFurnishingRectRect>;
  invalidArea: { name: string; area: IAutoMovieFurnishingRectangle } | undefined;
  overrides: IAutoMovieFurnishingLayout["overrides"];
  overrideEntries: readonly { role: string; override: IAutoMovieFurnishingOverride }[];
}
