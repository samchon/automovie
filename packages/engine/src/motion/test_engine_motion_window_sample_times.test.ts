import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";

export function test_engine_motion_window_sample_times(): void {
  assert.deepEqual(
    AutoMovieEngineMotionSampling.prepareWindowSampleTimes(2, 3, 2),
    [2, 2.5, 3],
    "a whole number of steps",
  );
  assert.deepEqual(
    AutoMovieEngineMotionSampling.prepareWindowSampleTimes(0, 1, 3).length,
    4,
    "four instants",
  );
  assert.deepEqual(
    AutoMovieEngineMotionSampling.prepareWindowSampleTimes(0, 1.1, 3).at(-1),
    1.1,
    "the last instant is the end",
  );
  assert.deepEqual(
    AutoMovieEngineMotionSampling.prepareWindowSampleTimes(0, 0, 24),
    [0],
    "an empty window",
  );
  const start: number = 2 ** 53;
  const end: number = start + 2;
  const narrow: number[] =
    AutoMovieEngineMotionSampling.prepareWindowSampleTimes(start, end, 4);
  assert.ok(
    narrow.length === 2 &&
    nclose(narrow[0]!, start, 0) &&
    nclose(narrow[1]!, end, 0),
    "spacing below the local ulp leaves precisely the two represented instants",
  );
  const limit: number = 2 ** 1023;
  const endpoint: number = 1.5 * limit;
  const wide: number[] = AutoMovieEngineMotionSampling.prepareWindowSampleTimes(
    -endpoint,
    endpoint,
    2 ** -1022,
  );
  const expected: readonly number[] = [
    -endpoint,
    -limit,
    -limit / 2,
    0,
    limit / 2,
    limit,
    endpoint,
  ];
  assert.ok(
    wide.length === expected.length &&
    expected.every((time, index): boolean => nclose(wide[index]!, time, 0)),
    "half-scaled arithmetic preserves all seven long-window sample instants",
  );
  assert.throws(
    () => AutoMovieEngineMotionSampling.prepareWindowSampleTimes(3, 2, 24),
    "a backwards window is refused",
  );
  assert.throws(
    () => AutoMovieEngineMotionSampling.prepareWindowSampleTimes(2, 3, 0),
    "a nonempty window with zero rate is refused",
  );
}
