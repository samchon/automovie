import { prepareLeg } from "./prepareLeg";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

/** A hip 0.1 m aside and 0.9 m up from the root, on a 0.85 m leg. */
const leg = prepareLeg({ x: 0.1, y: 0.9, z: 0 }, 0.85);

test("sinks the root until the hip stands one leg span above the ankle", () => {
  // The ankle straight beneath the hip: the hip rests 0.85 m above it, 0.05 m low.
  assert.ok(Math.abs(leg({ x: 0, y: 0, z: 0 }, 0, { x: 0.1, y: 0, z: 0 }) - -0.05) < 1e-12);
  // A 3-4-5 reach: 0.51 m forward leaves 0.68 m of height.
  assert.ok(Math.abs(leg({ x: 0, y: 0, z: 0 }, 0, { x: 0.1, y: 0.02, z: 0.51 }) - (0.02 + 0.68 - 0.9)) < 1e-12);
});

test("turns the hip with the root's yaw and follows its position on the floor", () => {
  // A half turn puts the hip 0.1 m to the other side of the moved root.
  assert.ok(Math.abs(leg({ x: 1, y: 5, z: 2 }, 180, { x: 0.9, y: 0, z: 2 }) - -0.05) < 1e-12);
});

test("sinks no further than the ankle's height once the ankle is out of reach", () => {
  assert.equal(leg({ x: 0, y: 0, z: 0 }, 0, { x: 0.1, y: 0.1, z: 2 }), 0.1 - 0.9);
});
