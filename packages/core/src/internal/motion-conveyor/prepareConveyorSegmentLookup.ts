import { AutoMovieCoreKeyframeSearch } from "../../math/optimization/AutoMovieCoreKeyframeSearch";
import type { IConveyorSegmentLookup } from "./IConveyorSegmentLookup";

/**
 * Prepare the lookup of a loop's segment by station, for strictly increasing
 * segment starts with the first at zero.
 *
 * `find` is one upper-bound search less one. `advance` moves forward one
 * segment at a time while the next one starts at or before the station, so it
 * gives the same index as `find` from any earlier answer.
 */
export function prepareConveyorSegmentLookup(
  count: number,
  start: (index: number) => number,
): IConveyorSegmentLookup {
  const firstAfter: (station: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAfter(count, start);
  const last: number = count - 1;
  return {
    find: (station: number): number => firstAfter(station) - 1,
    advance: (from: number, station: number): number => {
      let index: number = from;
      while (index < last && start(index + 1) <= station) ++index;
      return index;
    },
  };
}
