import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { ordered } from "./ordered";

void test("accepts equal or increasing bounds and refuses a minimum above its maximum", (): void => {
  const collector = new AutoMovieEngineViolationCollector();
  ordered(1, 1, "a", "scale", collector);
  ordered(0, 2, "b", "scale", collector);
  ordered(3, 2, "c", "scale", collector);
  assert.deepEqual(collector.items.map((v) => [v.path, v.expected, v.value]), [["c", "scale must be ordered, but 3 is above 2", { min: 3, max: 2 }]]);
});
