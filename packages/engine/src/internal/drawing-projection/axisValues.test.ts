import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { axisValues } from "./axisValues";

void test("yields the chosen coordinate of each point in order", (): void => {
  const points = [
    { x: 1, y: 2, z: 3 },
    { x: -4, y: 5, z: -6 },
  ];
  assert.deepEqual([...axisValues(points, "x")], [1, -4]);
  assert.deepEqual([...axisValues(points, "z")], [3, -6]);
  assert.deepEqual([...axisValues([], "y")], []);
});
