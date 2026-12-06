import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { digitTravel } from "./digitTravel";

test("measures the largest change across flexion, abduction and twist", () => {
  assert.equal(digitTravel([10, 0, 0], [40, -5, 2]), 30);
  assert.equal(digitTravel([0, 20, 0], [5, -25, 0]), 45);
  assert.equal(digitTravel([0, 0, -3], [0, 0, 4]), 7);
  assert.equal(digitTravel([7, 7, 7], [7, 7, 7]), 0);
  // Symmetric in its ends.
  assert.equal(digitTravel([40, -5, 2], [10, 0, 0]), 30);
});
