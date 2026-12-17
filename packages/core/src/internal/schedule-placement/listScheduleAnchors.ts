import type {
  IAutoMovieScheduleEntry,
  IAutoMovieScheduleWalk,
} from "@automovie/interface";

/**
 * Every name a later part may align to.
 *
 * @param walk The walk.
 * @returns The anchors and the tracks.
 */
export function listScheduleAnchors(
  walk: IAutoMovieScheduleWalk.IWalk,
): string[] {
  return [
    ...walk.anchored.map(
      (entry: IAutoMovieScheduleEntry): string => entry.intent.anchor!,
    ),
    ...Object.keys(walk.laws.cues ?? {}),
  ];
}
