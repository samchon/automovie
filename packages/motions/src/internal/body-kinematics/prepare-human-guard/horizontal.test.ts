import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { horizontal } from "./horizontal";

test("drops the vertical part and normalizes the rest", () => {
  const h = horizontal({ x: 3, y: 9, z: 4 });
  assert.ok(Math.abs(h.x - 0.6) < 1e-15 && h.y === 0 && Math.abs(h.z - 0.8) < 1e-15);
});

test("falls back to +z for a vertical or vanishing vector", () => {
  assert.deepEqual(horizontal({ x: 0, y: -2, z: 0 }), { x: 0, y: 0, z: 1 });
  assert.deepEqual(horizontal({ x: 1e-10, y: 1, z: 0 }), { x: 0, y: 0, z: 1 });
});
