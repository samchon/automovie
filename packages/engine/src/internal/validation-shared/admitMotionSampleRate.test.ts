import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { admitMotionSampleRate } from "./admitMotionSampleRate";

describe("admitMotionSampleRate", (): void => {
  test("a positive bounded rate, however small, is admitted silently", (): void => {
    const collector: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
    for (const rate of [Number.MIN_VALUE, 1, 240])
      assert.equal(admitMotionSampleRate(collector, "$in", rate), true);
    assert.deepEqual(collector.items, []);
  });

  test("zero, negative, unbounded and NaN rates are one range finding each", (): void => {
    for (const rate of [0, -1, Infinity, -Infinity, Number.NaN]) {
      const collector: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
      assert.equal(admitMotionSampleRate(collector, "$in", rate), false);
      assert.deepEqual(
        collector.items.map(({ kind, path, expected }) => [kind, path, expected]),
        [["range", "$in.sampleRate", `sampleRate must be > 0 and bounded, but was ${rate}`]],
      );
    }
  });
});
