import type {
  IAutoMovieContourLoft64,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  IAutoMoviePlanContourSlabs64Props,
} from "../../../geometry/curve/IAutoMoviePlanContourSlabs64Props";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";

/**
 * Address explicit intervals and events in the retained adjacent cuts.
 *
 * An empty section at an event is dropped only when the event is admitted, so an
 * unresolved event can lose its bracket to its own section. The refusal then
 * names what left the event unresolved, from `unsupported` in event order.
 */
export function admitContourBrackets64(
  slices: IAutoMoviePlanContourSlabs64Props["slices"],
  intervals: readonly IAutoMovieContourLoft64.IInterval[],
  events: readonly IAutoMovieContourLoft64.IEvent[],
  unsupported: readonly (string | undefined)[] = [],
): IAutoMovieResult<(number | undefined)[], IAutoMovieGeometryError, (number | undefined)[] | null> {
  const stations: Map<number, number> = new Map();
  for (const [index, slice] of slices.entries()) stations.set(slice.y, index);
  const slabs: (number | undefined)[] = [];
  const errors: IAutoMovieGeometryError[] = [];
  function slab(before: number, after: number): number | undefined {
    const lower: number | undefined = stations.get(before);
    const upper: number | undefined = stations.get(after);
    return lower !== undefined && lower + 1 === upper ? upper : undefined;
  }
  for (const [index, interval] of intervals.entries()) {
    const at: number | undefined = slab(interval.beforeMm, interval.afterMm);
    slabs.push(at);
    if (at === undefined)
      errors.push(...refuseGeometry(
        "surface",
        "Explicit contour interval addresses must select an adjacent saved pair",
        {
          path: `$input.intervals[${index}]`,
          value: interval,
          expected: "The adjacent retained lower and upper cut coordinates.",
          fix: "Address the interval using two consecutive retained sections.",
        },
      ).errors);
  }
  let eventBracketsAdmitted: boolean = true;
  for (const [index, event] of events.entries())
    if (slab(event.beforeMm, event.afterMm) === undefined) {
      eventBracketsAdmitted = false;
      const unresolved: string | undefined = unsupported[index];
      errors.push(...refuseGeometry(
        "surface",
        `Explicit contour events require adjacent saved brackets${unresolved === undefined ? "" : `. ${unresolved}`}`,
        {
          path: `$input.events[${index}]`,
          value: event,
          expected: "The adjacent retained lower and upper cut coordinates.",
          fix:
            unresolved === undefined
              ? "Declare the event against the consecutive sections that bracket it."
              : "Repair what leaves the event unresolved, then declare it against the consecutive sections that bracket it.",
        },
      ).errors);
    }
  return errors.length === 0
    ? { success: true, value: slabs }
    : { success: false, value: eventBracketsAdmitted ? slabs : null, errors };
}
