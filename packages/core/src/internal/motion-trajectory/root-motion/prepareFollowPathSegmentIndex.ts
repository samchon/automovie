import { AutoMovieCoreKeyframeSearch } from "../../../math/optimization/AutoMovieCoreKeyframeSearch";
import type { IFollowPathSegment } from "./IFollowPathSegment";

/**
 * A reader of the stretch containing arc length `s`; boundaries go to the
 * earlier one.
 */
export function prepareFollowPathSegmentIndex(
  segments: readonly IFollowPathSegment[],
): (s: number) => number {
  const last: IFollowPathSegment = segments[segments.length - 1]!;
  const length: number = last.from + last.length;
  const locate: (s: number) => number =
    AutoMovieCoreKeyframeSearch.prepareSegment(
      segments.length + 1,
      (index: number): number =>
        index === 0
          ? 0
          : segments[index - 1]!.from + segments[index - 1]!.length,
      "previous",
    );
  return (s: number): number =>
    s <= 0 ? 0 : s >= length ? segments.length - 1 : locate(s);
}
