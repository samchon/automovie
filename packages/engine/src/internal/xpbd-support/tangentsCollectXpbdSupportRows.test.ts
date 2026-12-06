import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { tangentsCollectXpbdSupportRows } from "./tangentsCollectXpbdSupportRows";

describe("tangentsCollectXpbdSupportRows", () => {
  const dot = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number =>
    a.x * b.x + a.y * b.y + a.z * b.z;

  test("spans the contact plane with two orthonormal tangents", () => {
    for (const n of [
      { x: 0, y: 1, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0.6, y: 0, z: 0.8 },
      { x: -0.8, y: 0.36, z: 0.48 },
    ]) {
      const [t1, t2] = tangentsCollectXpbdSupportRows(n);
      assert.ok(Math.abs(dot(t1!, n)) < 1e-12 && Math.abs(dot(t2!, n)) < 1e-12, JSON.stringify(n));
      assert.ok(Math.abs(dot(t1!, t2!)) < 1e-12);
      assert.ok(Math.abs(dot(t1!, t1!) - 1) < 1e-12 && Math.abs(dot(t2!, t2!) - 1) < 1e-12);
    }
  });

  test("orders the tangents right-handed about the normal", () => {
    const [t1, t2] = tangentsCollectXpbdSupportRows({ x: 0, y: 1, z: 0 });
    // t1 x t2 = n
    const crossY = t1!.z * t2!.x - t1!.x * t2!.z;
    assert.ok(Math.abs(crossY - 1) < 1e-12);
  });
});
