import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * Ordered sample clocks select the first key at or after the sample.
 *
 * Scenarios:
 *
 * 1. Interior queries find their next or exact key, with the first key winning a
 *    tie at a repeated endpoint.
 * 2. A sample before the first key selects it. An empty clock or a sample beyond
 *    the last key returns the clock's size.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Explains which index owns a tied or out-of-range query.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public engine operation with an empty clock and ordered boundary samples.
 * @evidence contracts/development/testing.md#independent-expectations Reads the earliest qualifying indices directly from the written key order.
 */
export function test_engine_math_keyframe_search(): void {
  const ends: readonly number[] = [0.5, 1.5, 1.5, 3];
  const firstAtOrAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      ends.length,
      (index: number): number => ends[index]!,
    );
  const empty: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(0, (): never => {
      throw new Error("an empty clock was read");
    });
  TestValidator.equals(
    "first key at or after the sample",
    [-1, 0.5, 0.51, 1.5, 1.51, 3, 4].map((t: number): number =>
      firstAtOrAfter(t),
    ),
    [0, 0, 1, 1, 3, 3, ends.length],
  );
  TestValidator.equals("an empty clock has no key", empty(0), 0);
}
