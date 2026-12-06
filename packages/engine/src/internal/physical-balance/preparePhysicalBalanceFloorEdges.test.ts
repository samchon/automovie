import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalBalanceFloorEdges } from "./preparePhysicalBalanceFloorEdges";

describe("preparePhysicalBalanceFloorEdges", () => {
  test("gives each edge its start, direction and squared length, closing the loop", () => {
    const a = { x: 0, y: 0, z: 0 };
    const b = { x: 3, y: 1, z: 0 };
    const c = { x: 3, y: 0, z: 4 };
    assert.deepEqual(preparePhysicalBalanceFloorEdges([a, b, c]), [
      { a, dx: 3, dz: 0, denominator: 9 },
      { a: b, dx: 0, dz: 4, denominator: 16 },
      { a: c, dx: -3, dz: -4, denominator: 25 },
    ]);
  });

  test("gives no edges for no polygon", () => {
    assert.deepEqual(preparePhysicalBalanceFloorEdges([]), []);
  });
});
