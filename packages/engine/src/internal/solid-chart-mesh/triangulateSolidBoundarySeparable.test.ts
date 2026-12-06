import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { ITriangulateSolidBoundaryCorner } from "./ITriangulateSolidBoundaryCorner";
import { triangulateSolidBoundarySeparable } from "./triangulateSolidBoundarySeparable";

describe("triangulateSolidBoundarySeparable", () => {
  const corner = (id: number, point: AutoMovieVector2Tuple): ITriangulateSolidBoundaryCorner => ({ id, lift: 0, point, original: point });
  const a = corner(0, [0, 0]);
  const b = corner(1, [2, 2]);

  test("admits a point outside the diagonal's box", () => {
    assert.equal(triangulateSolidBoundarySeparable(a, b, corner(2, [3, 1]), undefined, false, Infinity), true);
  });

  test("refuses a point on the diagonal", () => {
    assert.equal(triangulateSolidBoundarySeparable(a, b, corner(2, [1, 1]), undefined, false, Infinity), false);
  });

  test("admits a boxed point on either side that forms a represented strict triangle", () => {
    assert.equal(triangulateSolidBoundarySeparable(a, b, corner(2, [0.5, 1.5]), undefined, false, Infinity), true);
    assert.equal(triangulateSolidBoundarySeparable(a, b, corner(2, [1.5, 0.5]), undefined, false, Infinity), true);
  });

  test("refuses a boxed point whose triangle is not represented", () => {
    assert.equal(triangulateSolidBoundarySeparable(a, b, corner(2, [0.5, 1.5]), undefined, false, 0.1), false);
  });
});
