import type {
  IAutoMovieScheduleEntry,
  IAutoMovieScheduleWalk,
} from "@automovie/interface";

import type { ISchedulePlacementWalk } from "./ISchedulePlacementWalk";
import { PLACED_SCHEDULE_ANCHORS } from "./PLACED_SCHEDULE_ANCHORS";

/**
 * The placed entry whose intent declares an anchor.
 *
 * @param walk The walk.
 * @param anchor The anchor.
 * @returns The entry, or undefined while none is placed.
 */
export function findScheduleAnchor(
  walk: IAutoMovieScheduleWalk.IWalk,
  anchor: string,
): IAutoMovieScheduleEntry | undefined {
  const indexed: Pick<ISchedulePlacementWalk, "anchored" | typeof PLACED_SCHEDULE_ANCHORS> = walk;
  const admitted: Map<string, IAutoMovieScheduleEntry> | undefined = indexed[PLACED_SCHEDULE_ANCHORS];
  if (admitted !== undefined) return admitted.get(anchor);
  return walk.anchored.find(
    (entry: IAutoMovieScheduleEntry): boolean =>
      entry.intent.anchor === anchor,
  );
}
