import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareStaggerCloseTrack } from "./prepareStaggerCloseTrack";

const values = [
  { x: 0, y: 0, z: 0 },
  { x: 1, y: 0, z: 2 },
  { x: 1, y: 0, z: 4 },
];

test("passes each grid value at its own second", () => {
  const track = prepareStaggerCloseTrack(values, 2, 0.5);
  values.forEach((value, i) => assert.deepEqual(track(2 + 0.5 * i), value, String(i)));
});

test("interpolates linearly between grid seconds", () => {
  const track = prepareStaggerCloseTrack(values, 2, 0.5);
  assert.deepEqual(track(2.25), { x: 0.5, y: 0, z: 1 });
  assert.deepEqual(track(2.875), { x: 1, y: 0, z: 3.5 });
});

test("holds the last value after the grid ends", () => {
  const track = prepareStaggerCloseTrack(values, 2, 0.5);
  assert.deepEqual(track(9), values[2]);
});
