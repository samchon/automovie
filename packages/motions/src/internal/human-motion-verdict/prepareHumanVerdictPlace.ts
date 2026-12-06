import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionHumanVerdicts } from "@automovie/interface";

import type { HumanVerdictPlace } from "./HumanVerdictPlace";

/**
 * The action that has taken a person over at a film second, and which of its
 * name it is.
 */
export function prepareHumanVerdictPlace(
  spans: readonly IAutoMovieMotionHumanVerdicts.ISegment[],
): (t: number) => HumanVerdictPlace {
  const places: readonly HumanVerdictPlace[] = spans.map(
    (span): HumanVerdictPlace => ({
      act: span.name,
      instance: spans.filter(
        (s): boolean => s.id === span.id && s.index <= span.index,
      ).length,
    }),
  );
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      spans.length,
      (index: number): number => spans[index]!.entryTime,
    );
  return (t: number): HumanVerdictPlace => {
    return places[after(t) - 1] ?? { act: "", instance: 0 };
  };
}
