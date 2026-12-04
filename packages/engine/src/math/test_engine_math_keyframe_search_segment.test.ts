import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * `AutoMovieEngineKeyframeSearch.prepareSegment` owns the exact-key bias that clip,
 * motion and knot samplers request explicitly.
 *
 * Scenarios:
 *
 * 1. On keys [0, 1, 2, 3], an exact interior key selects the segment ending there
 *    under "previous" and the segment starting there under "next".
 * 2. An interior non-key time selects its straddling segment under both ties.
 * 3. Times before the first key or after the last select the end segments, and
 *    both end keys keep their end segment under either tie.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers interior ties and end-segment selection on a clock in seconds.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares both tie policies for the same four keys and reads the same seconds from both.
 * @evidence contracts/development/testing.md#independent-expectations The adjacent key pairs give the enumerated segment indices, with only the interior ties differing by policy.
 */
export function test_engine_math_keyframe_search_segment(): void {
  const keys: readonly number[] = [0, 1, 2, 3];
  const timeAt: (index: number) => number = (index: number): number =>
    keys[index]!;
  const preceding: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      keys.length,
      timeAt,
      "previous",
    );
  const following: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(keys.length, timeAt, "next");
  const times: readonly number[] = [-1, 0, 1, 1.5, 2, 3, 5];
  TestValidator.equals(
    "an exact interior key ends the preceding segment",
    times.map((t: number): number => preceding(t)),
    [0, 0, 0, 1, 1, 2, 2],
  );
  TestValidator.equals(
    "an exact interior key starts the following segment",
    times.map((t: number): number => following(t)),
    [0, 0, 1, 1, 2, 2, 2],
  );
}
