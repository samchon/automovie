import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fromPhysicalIcpControllerMotion } from "./fromPhysicalIcpControllerMotion";

describe("fromPhysicalIcpControllerMotion", () => {
  test("applies the across value both ways at rest", () => {
    assert.deepEqual(fromPhysicalIcpControllerMotion(undefined, 3, 2), [[2, 0], [0, 2]]);
  });

  test("is diag(along, across) on the caller's axes when moving along x", () => {
    assert.deepEqual(fromPhysicalIcpControllerMotion({ x: { x: 1, y: 0 }, y: { x: 0, y: 1 } }, 3, 2), [[3, 0], [0, 2]]);
  });

  test("swaps the diagonal when moving along y", () => {
    const m = fromPhysicalIcpControllerMotion({ x: { x: 0, y: 1 }, y: { x: -1, y: 0 } }, 3, 2);
    assert.deepEqual(m, [[2, 0], [0, 3]]);
  });

  test("keeps the trace and symmetry of R diag R^T on a diagonal motion", () => {
    const s: number = Math.SQRT1_2;
    const m = fromPhysicalIcpControllerMotion({ x: { x: s, y: s }, y: { x: -s, y: s } }, 3, 1);
    assert.ok(Math.abs(m[0]![0]! + m[1]![1]! - 4) < 1e-12);
    assert.ok(Math.abs(m[0]![1]! - m[1]![0]!) < 1e-12);
    // Off-diagonal (along - across) / 2 = 1.
    assert.ok(Math.abs(m[0]![1]! - 1) < 1e-12);
  });
});
