import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { positiveInteger } from "./positiveInteger";

void test("refuses zero and negative counts", (): void => {
  const collector = new AutoMovieEngineViolationCollector();
  positiveInteger(1, "a", "count", collector);
  positiveInteger(0, "b", "count", collector);
  positiveInteger(-2, "c", "count", collector);
  assert.deepEqual(collector.items.map((v) => v.path), ["b", "c"]);
  assert.equal(collector.items[0]!.expected, "count must be an integer > 0, but was 0");
});
