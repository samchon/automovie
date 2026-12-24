import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IPairTable } from "./IPairTable";
import { pairLinks } from "./pairLinks";

/** List the pairs of links that count over a time, one entry for each part of it with the same gaps. */
export function listStages(
  { during, moves, times }: IPairTable,
  first: Int32Array,
  { start, end }: IAutoMovieMotionInterval,
): readonly AutoMovieKinematicsClearanceMeasuring.IStage[] {
  return times
    .filter((time) => time.start < end && start < time.end)
    .map((time) => ({ until: Math.min(time.end, end), pairs: pairLinks(during(time), moves, first) }));
}
