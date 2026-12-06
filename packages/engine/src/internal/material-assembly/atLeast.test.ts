import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { atLeast } from "./atLeast";

void test("accepts the limit itself and refuses a present value below it", (): void => {
  const collector = new AutoMovieEngineViolationCollector();
  atLeast(0, 0, "$input.a", "share", collector);
  atLeast(null, 0, "$input.b", "share", collector);
  atLeast(-1, 0, "$input.c", "share", collector);
  assert.deepEqual(collector.items.map((v) => [v.path, v.expected]), [["$input.c", "share must be >= 0, but was -1"]]);
});
