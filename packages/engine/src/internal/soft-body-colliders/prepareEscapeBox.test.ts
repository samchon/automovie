import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareEscapeBox } from "./prepareEscapeBox";

const escape = prepareEscapeBox({
  kind: "box",
  id: "crate",
  min: { x: 0, y: 0, z: 0 },
  max: { x: 4, y: 2, z: 6 },
});

function escaped(x: number, y: number, z: number): number[] {
  const predicted: Float64Array = Float64Array.from([x, y, z]);
  escape(predicted, 0);
  return Array.from(predicted);
}

test("moves an inside particle out through its least-penetrated face", () => {
  assert.deepEqual(escaped(1, 0.5, 3), [1, 0, 3]);
  assert.deepEqual(escaped(3.5, 1, 3), [4, 1, 3]);
});

test("takes the first axis when two faces tie", () => {
  // x and y both sit one metre deep; x comes first.
  assert.deepEqual(escaped(1, 1, 3), [0, 1, 3]);
});

test("takes the maximum side when one axis's two faces tie", () => {
  assert.deepEqual(escaped(2, 1, 3), [2, 2, 3]);
});

test("leaves a particle on a face or outside where it is", () => {
  assert.deepEqual(escaped(0, 1, 1), [0, 1, 1]);
  assert.deepEqual(escaped(2, 2, 3), [2, 2, 3]);
  assert.deepEqual(escaped(-1, 1, 3), [-1, 1, 3]);
});
