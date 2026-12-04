import type { IAutoMovieConicHermite } from "@automovie/interface";

import { locateReading } from "./locateReading";
import type { Located } from "./Located";

export function point(
  patch: IAutoMovieConicHermite.IPatch,
  angle: number,
): readonly [number, number] | null {
  const selected: Located | null = locateReading(patch, angle);
  return selected !== null ? selected.reading.point : null;
}
