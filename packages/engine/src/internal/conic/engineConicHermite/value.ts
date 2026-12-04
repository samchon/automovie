import type { IAutoMovieConicHermite } from "@automovie/interface";

import { unread } from "./unread";
import { locateReading } from "./locateReading";
import type { Located } from "./Located";

export function value(
  patch: IAutoMovieConicHermite.IPatch,
  angle: number,
): number {
  const selected: Located | null = locateReading(patch, angle);
  if (selected === null) throw unread(patch, angle);
  const value: number =
    selected.position === "first"
      ? patch.extent
      : Math.hypot(...selected.reading.point);
  if (value <= 0)
    throw new Error(`G2 conic end has no positive radius at angle ${angle}`);
  return value;
}
