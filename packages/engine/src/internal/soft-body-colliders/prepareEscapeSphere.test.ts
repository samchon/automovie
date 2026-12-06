import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareEscapeSphere } from "./prepareEscapeSphere";

const escape = prepareEscapeSphere({
  kind: "sphere",
  id: "ball",
  center: { x: 1, y: 2, z: 3 },
  radius: 2,
});

test("pushes an inside particle radially onto the surface", () => {
  const predicted: Float64Array = Float64Array.from([9, 9, 9, 1, 3, 3]);
  escape(predicted, 3);
  assert.deepEqual(Array.from(predicted), [9, 9, 9, 1, 4, 3]);
});

test("leaves a particle on or outside the surface where it is", () => {
  const predicted: Float64Array = Float64Array.from([1, 2, 5, 4, 2, 3]);
  escape(predicted, 0);
  escape(predicted, 3);
  assert.deepEqual(Array.from(predicted), [1, 2, 5, 4, 2, 3]);
});

test("lifts a particle at the centre straight up", () => {
  const predicted: Float64Array = Float64Array.from([1, 2, 3]);
  escape(predicted, 0);
  assert.deepEqual(Array.from(predicted), [1, 4, 3]);
});
