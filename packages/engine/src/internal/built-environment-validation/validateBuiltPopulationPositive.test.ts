import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateBuiltPopulationPositive } from "./validateBuiltPopulationPositive";

void test("reports a missing value like a non-positive one", (): void => {
  const collector = new AutoMovieEngineViolationCollector();
  validateBuiltPopulationPositive(0.5, "a", "spacing", collector);
  validateBuiltPopulationPositive(undefined, "b", "spacing", collector);
  validateBuiltPopulationPositive(0, "c", "spacing", collector);
  assert.deepEqual(collector.items.map((v) => [v.path, v.expected, v.value]), [
    ["b", "spacing must be > 0, but was undefined", null],
    ["c", "spacing must be > 0, but was 0", 0],
  ]);
});
