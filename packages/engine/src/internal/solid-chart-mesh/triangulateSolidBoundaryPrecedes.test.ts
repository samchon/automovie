import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { ITriangulateSolidBoundaryCorner } from "./ITriangulateSolidBoundaryCorner";
import { triangulateSolidBoundaryPrecedes } from "./triangulateSolidBoundaryPrecedes";

function tip(id: number, lift: number): ITriangulateSolidBoundaryCorner {
  return { id, lift, point: [0, 0], original: [0, 0] };
}

describe("triangulateSolidBoundaryPrecedes", () => {
  test("orders by arc, then id, then lift", () => {
    const rows: [number, ITriangulateSolidBoundaryCorner, number, number, number, boolean][] = [
      [1, tip(9, 9), 2, 0, 0, true],
      [3, tip(0, 0), 2, 9, 9, false],
      [2, tip(1, 9), 2, 2, 0, true],
      [2, tip(3, 0), 2, 2, 9, false],
      [2, tip(2, 0), 2, 2, 1, true],
      [2, tip(2, 1), 2, 2, 0, false],
    ];
    for (const [arc, corner, bestArc, bestId, bestLift, expected] of rows)
      assert.equal(triangulateSolidBoundaryPrecedes(arc, corner, bestArc, bestId, bestLift), expected);
  });

  test("keeps the first occurrence of an equal key", () => {
    assert.equal(triangulateSolidBoundaryPrecedes(2, tip(2, 1), 2, 2, 1), false);
  });
});
