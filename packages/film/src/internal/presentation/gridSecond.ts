import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import type { IPresentationGrid } from "./IPresentationGrid";
import { gridTimestamp } from "./gridTimestamp";

/** The film second at which a frame starts. */
export function gridSecond(grid: IPresentationGrid, frame: number): number {
  const { ticks, timeBase }: IAutoMovieDeliveryContentAudit.ITimestamp =
    gridTimestamp(grid, frame);
  return (ticks * timeBase[0]) / timeBase[1];
}
