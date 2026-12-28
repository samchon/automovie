import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import type { IPresentationGrid } from "./IPresentationGrid";

/** The exact start of a frame on the clock of its stream. */
export function gridTimestamp(
  { ticksPerFrame, timeBase }: IPresentationGrid,
  frame: number,
): IAutoMovieDeliveryContentAudit.ITimestamp {
  return { ticks: frame * ticksPerFrame, timeBase };
}
