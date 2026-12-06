import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateAngleRange } from "./validateAngleRange";

describe("validateAngleRange", (): void => {
  test("admits an ordered or degenerate range and reports an inverted one", (): void => {
    const collector = new AutoMovieEngineViolationCollector();
    validateAngleRange({ min: -1, max: 1 }, "$a", collector);
    validateAngleRange({ min: 0.5, max: 0.5 }, "$b", collector);
    validateAngleRange({ min: 1, max: -1 }, "$c", collector);
    assert.deepEqual(collector.items.map(({ kind, path }) => [kind, path]), [["range", "$c"]]);
  });
});
