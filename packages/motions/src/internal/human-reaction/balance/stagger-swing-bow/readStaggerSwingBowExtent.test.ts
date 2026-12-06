import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { readStaggerSwingBowExtent } from "./readStaggerSwingBowExtent";

const SQUARE = [
  { x: 0, y: 5, z: 0 },
  { x: 2, y: -5, z: 0 },
  { x: 2, y: 0, z: 1 },
  { x: 0, y: 0, z: 1 },
];

test("projects floor points on a floor axis, ignoring their height", () => {
  assert.deepEqual(readStaggerSwingBowExtent(SQUARE, { x: 1, y: 0, z: 0 }), [0, 2]);
  assert.deepEqual(readStaggerSwingBowExtent(SQUARE, { x: 0, y: 9, z: -1 }), [-1, 0]);
  const [lo, hi] = readStaggerSwingBowExtent(SQUARE, { x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2 });
  assert.ok(Math.abs(lo) < 1e-12 && Math.abs(hi - 3 * Math.SQRT1_2) < 1e-12);
});

test("is empty, lo above hi, with no points", () => {
  assert.deepEqual(readStaggerSwingBowExtent([], { x: 1, y: 0, z: 0 }), [Infinity, -Infinity]);
});
