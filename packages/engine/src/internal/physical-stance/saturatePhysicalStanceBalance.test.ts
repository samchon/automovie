import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { saturatePhysicalStanceBalance } from "./saturatePhysicalStanceBalance";

describe("saturatePhysicalStanceBalance", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const aboutY = (angle: number) => ({ x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) });

  test("returns the intended turn within the limit", () => {
    const intended = aboutY(0.3);
    assert.equal(saturatePhysicalStanceBalance(identity, intended, 0.5), intended);
  });

  test("turns only the limit toward the intended orientation", () => {
    const q = saturatePhysicalStanceBalance(identity, aboutY(1), 0.5);
    const expected = aboutY(0.5);
    for (const k of ["x", "y", "z", "w"] as const) assert.ok(Math.abs(q[k] - expected[k]) < 1e-12);
  });

  test("takes the short way round for a double-covered turn", () => {
    const far = aboutY(1);
    const q = saturatePhysicalStanceBalance(identity, { x: -far.x, y: -far.y, z: -far.z, w: -far.w }, 0.5);
    const expected = aboutY(0.5);
    for (const k of ["x", "y", "z", "w"] as const) assert.ok(Math.abs(q[k] - expected[k]) < 1e-12);
  });
});
