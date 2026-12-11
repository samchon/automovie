import type { IAutoMovieFurnishingRectangle } from "@automovie/interface";

/** The first named keep-clear area that does not fit the authored room. */
export interface IFurnishRoomInvalidArea {
  name: string;
  area: IAutoMovieFurnishingRectangle;
}
