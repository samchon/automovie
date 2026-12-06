import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareEscapePlane } from "./prepareEscapePlane";

// An unnormalized upward normal; the plane is y = 1.
const escape = prepareEscapePlane({
  kind: "plane",
  id: "floor",
  normal: { x: 0, y: 2, z: 0 },
  offset: 1,
});

test("pushes a particle below the plane along its unit normal", () => {
  const predicted: Float64Array = Float64Array.from([5, 0.25, -7]);
  escape(predicted, 0);
  assert.deepEqual(Array.from(predicted), [5, 1, -7]);
});

test("leaves a particle on or above the plane where it is", () => {
  const predicted: Float64Array = Float64Array.from([0, 1, 0, 0, 3, 0]);
  escape(predicted, 0);
  escape(predicted, 3);
  assert.deepEqual(Array.from(predicted), [0, 1, 0, 0, 3, 0]);
});
