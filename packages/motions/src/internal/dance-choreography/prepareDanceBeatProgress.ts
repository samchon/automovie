import type { IAutoMovieMotionHumanDanceBeats } from "@automovie/interface";
import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";

/** Prepare the inverse beat reader, in beats since the first cue. */
export function prepareDanceBeatProgress(
  beats: IAutoMovieMotionHumanDanceBeats,
): (t: number) => number {
  const times: number[] = Array.from(
    { length: beats.count },
    (_: unknown, i: number): number => beats.at(i + 1),
  );
  const first: number = times[0]!;
  const last: number = times[times.length - 1]!;
  const segment: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      times.length,
      (i: number): number => times[i]!,
      "next",
    );
  // Each beat's own span to the next, read linearly.
  const along: ((value: number) => number)[] = times
    .slice(0, -1)
    .map(
      (from: number, i: number): ((value: number) => number) =>
        AutoMovieMotionHumanPhases.prepareProgress({
          from,
          to: times[i + 1]!,
          shape: "linear",
        }),
    );
  return (t: number): number => {
    if (t <= first) return (t - first) / beats.period;
    if (t >= last) return times.length - 1 + (t - last) / beats.period;
    const before: number = segment(t);
    return before + along[before]!(t);
  };
}
