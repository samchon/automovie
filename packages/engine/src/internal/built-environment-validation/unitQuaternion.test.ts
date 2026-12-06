import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { unitQuaternion } from "./unitQuaternion";

void test("accepts a norm within 1e-6 of one and refuses a larger deviation", (): void => {
  const collector = new AutoMovieEngineViolationCollector();
  unitQuaternion({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, "a", "slot", collector);
  unitQuaternion({ x: 0, y: 0, z: 0, w: 1 + 5e-7 }, "b", "slot", collector);
  unitQuaternion({ x: 0, y: 0, z: 0, w: 2 }, "c", "slot", collector);
  assert.deepEqual(collector.items.map((v) => [v.path, v.expected]), [["c", "slot must be a unit quaternion, but its norm was 2"]]);
});
