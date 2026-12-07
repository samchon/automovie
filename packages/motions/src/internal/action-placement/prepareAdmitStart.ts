import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * An action starts within the film and no earlier than the one before it.
 */
export function prepareAdmitStart(
  name: AutoMovieMotionHumanActionKey,
  previous: IAutoMovieMotionHumanSegment | undefined,
  floor: number,
): (start: number) => void {
  return (start: number): void => {
    if (start >= floor - 1e-9) return;
    throw new AutoMovieMotionHumanRefusal({
      kind: "cut",
      axis: "sync",
      value: start,
      feasible: {
        kind: "range",
        minimum: Math.max(0, floor),
        maximum: null,
        unit: "s",
      },
      reason: `${name} would start at ${start.toFixed(2)} s, before ${
        start < -1e-9 || previous === undefined
          ? "the film begins"
          : `${previous.name} begins at ${previous.entryTime.toFixed(2)} s`
      }`,
      fix: "align it to a later instant, or give it a smaller negative offset",
    });
  };
}
