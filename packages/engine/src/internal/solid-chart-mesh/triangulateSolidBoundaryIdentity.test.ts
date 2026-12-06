import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { ITriangulateSolidBoundaryCorner } from "./ITriangulateSolidBoundaryCorner";
import { triangulateSolidBoundaryIdentity } from "./triangulateSolidBoundaryIdentity";

function corner(id: number, lift: number): ITriangulateSolidBoundaryCorner {
  return { id, lift, point: [0, 0], original: [0, 0] };
}

describe("triangulateSolidBoundaryIdentity", () => {
  test("names an edge by its ordered ids and the turn from the lower id", () => {
    assert.deepEqual(triangulateSolidBoundaryIdentity(corner(2, 1), corner(5, 3)), ["2/5", 2]);
    assert.deepEqual(triangulateSolidBoundaryIdentity(corner(5, 3), corner(2, 1)), ["2/5", 2]);
    assert.deepEqual(triangulateSolidBoundaryIdentity(corner(5, 1), corner(2, 3)), ["2/5", -2]);
  });

  test("reads a loop on one vertex by its unsigned turn", () => {
    assert.deepEqual(triangulateSolidBoundaryIdentity(corner(4, 1), corner(4, -2)), ["4/4", 3]);
    assert.deepEqual(triangulateSolidBoundaryIdentity(corner(4, -2), corner(4, 1)), ["4/4", 3]);
  });
});
