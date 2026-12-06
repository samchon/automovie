import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { carry } from "./carry";

describe("carry", () => {
  test("turns the frame by the least rotation from +Z to +X: a quarter turn about +Y", () => {
    const q = carry({ x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 });
    const sign: number = Math.sign(q.w);
    assert.ok(Math.abs(sign * q.y - Math.SQRT1_2) < 1e-15 && Math.abs(sign * q.w - Math.SQRT1_2) < 1e-15);
    assert.ok(Math.abs(q.x) + Math.abs(q.z) < 1e-15);
  });

  test("leaves the frame where the tangent does not turn", () => {
    const frame = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };
    const q = carry(frame, { x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 0 });
    assert.ok(Math.abs(q.x - 0.5) + Math.abs(q.y - 0.5) + Math.abs(q.z - 0.5) + Math.abs(q.w - 0.5) < 1e-15);
  });
});
