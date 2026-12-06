import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { ITriangulateSolidBoundaryCorner } from "./ITriangulateSolidBoundaryCorner";
import { triangulateSolidBoundaryLocality } from "./triangulateSolidBoundaryLocality";

function corner(id: number, y: number): ITriangulateSolidBoundaryCorner {
  return { id, lift: 0, point: [0, y], original: [0, y] };
}

describe("triangulateSolidBoundaryLocality", () => {
  test("takes the largest phase travel over two cyclically adjacent steps", () => {
    // Steps over y = 0, 1, 3: 1 + 2 = 3, 2 + 3 = 5, 3 + 1 = 4.
    assert.equal(triangulateSolidBoundaryLocality([corner(0, 0), corner(1, 1), corner(2, 3)]), 5);
  });

  test("reads zero for a loop without phase travel", () => {
    assert.equal(triangulateSolidBoundaryLocality([corner(0, 2), corner(1, 2), corner(2, 2)]), 0);
  });
});
