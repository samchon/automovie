import { assert, test } from "../../../../../../../../tooling/test-runner/src/support/unit";
import { prepareShift } from "./prepareShift";

test("starts at rest at the push and peaks at speed / (w0 e) one time constant later", () => {
  const local = { x: 0.6, y: 0, z: 0.8 };
  const shift = prepareShift(local, 0.5, 4);
  assert.deepEqual(shift(0), { x: 0, y: 0, z: 0 });
  const peak = shift(1 / 4);
  const magnitude = 0.5 / (4 * Math.E);
  assert.ok(Math.abs(Math.hypot(peak.x, peak.z) - magnitude) < 1e-15);
  for (const t of [0.2, 0.3]) {
    const near = shift(t);
    assert.ok(Math.hypot(near.x, near.z) < magnitude, String(t));
  }
});

test("leaves along the push at the centre's speed and returns toward the origin", () => {
  const shift = prepareShift({ x: 1, y: 0, z: 0 }, 0.5, 4);
  const h = 1e-7;
  assert.ok(Math.abs(shift(h).x / h - 0.5) < 1e-6);
  assert.ok(shift(3).x < 1e-5 && shift(3).x > 0);
});
