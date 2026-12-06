import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { above } from "./above";

void test("refuses a present value at or below the limit and ignores null", (): void => {
  const collector = new AutoMovieEngineViolationCollector();
  above(0.1, 0, "$input.a", "gap", collector);
  above(null, 0, "$input.b", "gap", collector);
  above(0, 0, "$input.c", "gap", collector);
  assert.deepEqual(collector.items.map((v) => [v.path, v.expected]), [["$input.c", "gap must be > 0, but was 0"]]);
});
