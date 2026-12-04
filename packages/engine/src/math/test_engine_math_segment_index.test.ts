import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * Binary segment lookup retains the ending-segment tie at an interior key.
 *
 * Scenarios:
 *
 * 1. Length-2, length-3, irregular and 200-key increasing arrays agree with a
 *    direct inclusive linear scan at every midpoint, interior key and two
 *    off-grid times.
 * 2. A two-key sequence returns zero, exact interior keys choose their preceding
 *    segment, and strict-interior first/last midpoints select their straddling
 *    segment.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers ordered segment lookup, including exact interior keys and strict interior midpoints.
 * @evidence contracts/development/testing.md#behavioral-verification Calls segmentIndex on two-key, short, irregular and 200-key arrays at exact keys, midpoints and off-grid times.
 * @evidence contracts/development/testing.md#independent-expectations An inclusive linear scan is independent of the binary search. The explicit assertions pin the preceding segment at a tie and the straddling segment at a midpoint.
 */
export function test_engine_math_segment_index(): void {
  const arrays: number[][] = [
    [0, 1],
    [0, 1, 2],
    [0, 0.5, 2, 2.25, 10],
    Array.from({ length: 200 }, (_: unknown, i: number): number => i * 0.5),
  ];

  for (const times of arrays) {
    const last: number = times[times.length - 1]!;
    const queries: number[] = [];
    for (let i: number = 0; i < times.length - 1; ++i)
      queries.push((times[i]! + times[i + 1]!) / 2); // segment midpoints
    for (let i: number = 1; i < times.length - 1; ++i) queries.push(times[i]!); // interior keys
    queries.push(times[0]! + (last - times[0]!) * 0.137); // off-grid low
    queries.push(times[0]! + (last - times[0]!) * 0.911); // off-grid high

    const segment = AutoMovieEngineKeyframeSearch.prepareSegment(
      times.length,
      at(times),
      "previous",
    );
    for (const time of queries)
      if (time > times[0]! && time < last)
        TestValidator.equals(
          `segmentIndex matches linear scan (len ${times.length}, t=${time})`,
          segment(time),
          linearSegment(times, time),
        );
  }

  const t: number[] = [0, 1, 2, 3];
  const segment = AutoMovieEngineKeyframeSearch.prepareSegment(
    t.length,
    at(t),
    "previous",
  );
  TestValidator.equals(
    "two keys define only segment zero",
    AutoMovieEngineKeyframeSearch.prepareSegment(2, at([0, 5]), "previous")(3),
    0,
  );
  TestValidator.equals(
    "exact interior key k=1 resolves to segment [0,1]",
    segment(1),
    0,
  );
  TestValidator.equals(
    "exact interior key k=2 resolves to segment [1,2]",
    segment(2),
    1,
  );
  TestValidator.equals(
    "midpoint of the first segment resolves to 0",
    segment(0.5),
    0,
  );
  TestValidator.equals(
    "midpoint of the last segment resolves to 2",
    segment(2.5),
    2,
  );
}

// The pre-optimization behavior: the first i with times[i] <= time <=
// times[i+1], given times[0] < time < times[last], the exact scan both
// samplers ran before the binary search replaced it.
function linearSegment(times: readonly number[], time: number): number {
  for (let i: number = 0; i < times.length - 1; ++i)
    if (time >= times[i]! && time <= times[i + 1]!) return i;
  throw new Error("time outside interior");
}

const at: (times: readonly number[]) => (i: number) => number =
  (times: readonly number[]): ((i: number) => number) =>
  (i: number): number =>
    times[i]!;
