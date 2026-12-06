import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { preparePolyline } from "./preparePolyline";

test("reads unequal chords by distance across a shared waypoint", () => {
  const route = preparePolyline([
    { x: 0, y: 0, z: 0 },
    { x: 3, y: 0, z: 0 },
    { x: 3, y: 0, z: 4 },
  ]);
  assert.deepEqual(route.lengths, [0, 3, 7]);
  assert.equal(route.total, 7);
  assert.deepEqual([7, 0, 3, 5, 5].map((distance) => route.at(distance)), [
    { x: 3, y: 0, z: 4 },
    { x: 0, y: 0, z: 0 },
    { x: 3, y: 0, z: 0 },
    { x: 3, y: 0, z: 2 },
    { x: 3, y: 0, z: 2 },
  ]);
});

test("adds no length for a repeated point and reads past it", () => {
  const route = preparePolyline([
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 2, z: 0 },
  ]);
  assert.deepEqual(route.lengths, [0, 0, 2]);
  assert.deepEqual(route.at(0.5), { x: 0, y: 0.5, z: 0 });
});
