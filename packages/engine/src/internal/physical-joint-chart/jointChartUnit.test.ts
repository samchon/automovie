import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { jointChartUnit } from "./jointChartUnit";

describe("jointChartUnit", () => {
  test("reads each axis's unit vector", () => {
    assert.deepEqual(jointChartUnit("x"), { x: 1, y: 0, z: 0 });
    assert.deepEqual(jointChartUnit("y"), { x: 0, y: 1, z: 0 });
    assert.deepEqual(jointChartUnit("z"), { x: 0, y: 0, z: 1 });
  });
});
