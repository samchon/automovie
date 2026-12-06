import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { facing } from "./facing";

describe("facing", () => {
  test("is the identity for a +Z tangent under +Y up", () => {
    const q = facing({ x: 0, y: 0, z: 1 }, { x: 0, y: 1, z: 0 });
    assert.ok(Math.abs(Math.abs(q.w) - 1) < 1e-15);
  });

  test("is a quarter turn about +Y for a +X tangent", () => {
    const q = facing({ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
    const sign: number = Math.sign(q.w);
    assert.ok(Math.abs(sign * q.y - Math.SQRT1_2) < 1e-15 && Math.abs(sign * q.w - Math.SQRT1_2) < 1e-15);
  });

  test("keeps +Y square to a climbing tangent, leaning toward up", () => {
    // Climbing at 45° toward +Z pitches the frame up by a quarter of a half turn about -X.
    const q = facing({ x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2 }, { x: 0, y: 1, z: 0 });
    const sign: number = Math.sign(q.w);
    assert.ok(Math.abs(sign * q.x + Math.sin(Math.PI / 8)) < 1e-15 && Math.abs(sign * q.w - Math.cos(Math.PI / 8)) < 1e-15);
  });
});
