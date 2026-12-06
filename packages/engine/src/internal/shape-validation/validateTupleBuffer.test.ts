import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateTupleBuffer } from "./validateTupleBuffer";

describe("validateTupleBuffer", (): void => {
  test("reports a length that is not a whole number of tuples", (): void => {
    const collector = new AutoMovieEngineViolationCollector();
    validateTupleBuffer([], 3, "$a", collector);
    validateTupleBuffer([1, 2, 3, 4, 5, 6], 3, "$b", collector);
    validateTupleBuffer([1, 2, 3, 4], 3, "$c", collector);
    assert.deepEqual(collector.items.map(({ kind, path, value }) => [kind, path, value]), [["type", "$c", 4]]);
  });
});
