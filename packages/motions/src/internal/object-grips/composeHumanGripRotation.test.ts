import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { composeHumanGripRotation } from "./composeHumanGripRotation";

test("composes the hand's rotation before the offset's and renormalizes", () => {
  const s: number = Math.SQRT1_2;
  // Two quarter turns about z compose to a half turn about z.
  const half = composeHumanGripRotation({ x: 0, y: 0, z: s, w: s }, { x: 0, y: 0, z: s, w: s });
  assert.ok(Math.abs(Math.abs(half.z) - 1) < 1e-15 && Math.abs(half.w) < 1e-15);
  // The order matters: a quarter turn about x then about y is
  // (0.5, 0.5, 0.5, 0.5); the reverse order flips the z component.
  const xy = composeHumanGripRotation({ x: s, y: 0, z: 0, w: s }, { x: 0, y: s, z: 0, w: s });
  assert.ok(Math.abs(xy.x - 0.5) < 1e-15 && Math.abs(xy.y - 0.5) < 1e-15);
  assert.ok(Math.abs(xy.z - 0.5) < 1e-15 && Math.abs(xy.w - 0.5) < 1e-15);
  const yx = composeHumanGripRotation({ x: 0, y: s, z: 0, w: s }, { x: s, y: 0, z: 0, w: s });
  assert.ok(Math.abs(yx.z + 0.5) < 1e-15);
  // A scaled product comes back unit length.
  const scaled = composeHumanGripRotation({ x: 0, y: 0, z: 0, w: 2 }, { x: 0, y: 0, z: 0, w: 3 });
  assert.deepEqual(scaled, { x: 0, y: 0, z: 0, w: 1 });
});
