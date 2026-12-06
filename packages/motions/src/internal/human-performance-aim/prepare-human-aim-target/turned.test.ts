import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { turned } from "./turned";

test("keeps a body-frame vector unchanged when facing +Z", () => {
  assert.deepEqual(turned({ x: 0, y: 0, z: 1 }, { x: 0.5, y: 1, z: 2 }), { x: 0.5, y: 1, z: 2 });
});

test("turns the vector's lateral and forward parts with the facing, keeping its height", () => {
  // Facing +X, forward maps to +X and the body's +X (left) maps to -Z.
  assert.deepEqual(turned({ x: 1, y: 0, z: 0 }, { x: 0.5, y: 1, z: 2 }), { x: 2, y: 1, z: -0.5 });
  // Facing -Z reverses both level parts.
  assert.deepEqual(turned({ x: 0, y: 0, z: -1 }, { x: 0.5, y: 1, z: 2 }), { x: -0.5, y: 1, z: -2 });
});
