import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareDisplacement } from "./prepareDisplacement";

test("follows the projectile's closed form from its take-off second", () => {
  // Thrown at 3 m/s forward and 4 m/s up under 10 m/s², the apex comes at
  // 0.4 s, 0.8 m up and 1.2 m ahead.
  const at = prepareDisplacement(2, { x: 0, y: 4, z: 3 }, 10);
  assert.deepEqual(at(2), { x: 0, y: 0, z: 0 });
  const apex = at(2.4);
  assert.ok(Math.abs(apex.y - 0.8) <= 1e-12);
  assert.ok(Math.abs(apex.z - 1.2) <= 1e-12);
  // The parabola is symmetric about its apex and lands at 0.8 s.
  assert.ok(Math.abs(at(2.3).y - at(2.5).y) <= 1e-12);
  assert.ok(Math.abs(at(2.8).y) <= 1e-12);
});
