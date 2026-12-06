import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { softVectorMagnitude } from "./softVectorMagnitude";

test("measures Pythagorean quadruples exactly", () => {
  assert.equal(softVectorMagnitude({ x: 3, y: 4, z: 12 }), 13);
  assert.equal(softVectorMagnitude({ x: -2, y: 3, z: -6 }), 7);
  assert.equal(softVectorMagnitude({ x: 0, y: -5, z: 0 }), 5);
});

test("reads zero for the zero vector, signed zeros included", () => {
  assert.equal(softVectorMagnitude({ x: -0, y: 0, z: -0 }), 0);
});
