import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { composeHumanHandAlignment } from "./composeHumanHandAlignment";

test("multiplies the world rotation by the inverse rest and renormalizes", () => {
  const s: number = Math.SQRT1_2;
  // A quarter turn about y times the inverse of a quarter turn about y is the identity.
  const none = composeHumanHandAlignment({ x: 0, y: s, z: 0, w: s }, { x: 0, y: -s, z: 0, w: s });
  assert.ok(Math.abs(Math.abs(none.w) - 1) < 1e-15);
  // world * inverse in that order: x then inverse y gives (0.5, -0.5, -0.5, 0.5).
  const ordered = composeHumanHandAlignment({ x: s, y: 0, z: 0, w: s }, { x: 0, y: -s, z: 0, w: s });
  assert.ok(Math.abs(ordered.x - 0.5) < 1e-15 && Math.abs(ordered.y + 0.5) < 1e-15);
  assert.ok(Math.abs(ordered.z + 0.5) < 1e-15 && Math.abs(ordered.w - 0.5) < 1e-15);
  // Scaled inputs come back unit length.
  const unit = composeHumanHandAlignment({ x: 0, y: 0, z: 0, w: 3 }, { x: 0, y: 0, z: 0, w: 0.5 });
  assert.deepEqual(unit, { x: 0, y: 0, z: 0, w: 1 });
});
