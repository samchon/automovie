import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HumanFitBalanceBase } from "./HumanFitBalanceBase";

describe("HumanFitBalanceBase", () => {
  test("keeps the hull's corners with the bearing points they project, dropping an inner one", () => {
    const base = HumanFitBalanceBase([
      { x: 0, y: 0.1, z: 0 },
      { x: 2, y: 0, z: 0 },
      { x: 1, y: 0, z: 0.5 },
      { x: 2, y: 0, z: 2 },
      { x: 0, y: 0, z: 2 },
    ]);
    assert.deepEqual(base.corners.map(({ i }) => i).sort(), [0, 1, 3, 4]);
    assert.equal(base.normals.length, 4);
    // Every normal points inward to the square's middle.
    base.normals.forEach((n, k) => {
      const a = base.anchors[k]!;
      assert.ok(n.x * (1 - a.x) + n.z * (1 - a.z) > 0);
    });
  });

  test("reads a lone bearing point as a point base", () => {
    const base = HumanFitBalanceBase([{ x: 0.2, y: 0, z: 0.4 }]);
    assert.deepEqual(base.corners, [{ x: 0.2, z: 0.4, i: 0 }]);
    assert.ok(base.through.every((t) => t.kind === "point"));
  });
});
