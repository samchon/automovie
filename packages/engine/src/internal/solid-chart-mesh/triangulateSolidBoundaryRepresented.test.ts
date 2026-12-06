import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { ITriangulateSolidBoundaryCorner } from "./ITriangulateSolidBoundaryCorner";
import { triangulateSolidBoundaryRepresented } from "./triangulateSolidBoundaryRepresented";

describe("triangulateSolidBoundaryRepresented", () => {
  const corner = (id: number, original: AutoMovieVector2Tuple, lift: number = 0): ITriangulateSolidBoundaryCorner => ({ id, lift, point: original, original });
  const a = corner(0, [0, 0]);
  const b = corner(1, [1, 0]);
  const c = corner(2, [0, 1]);

  test("admits a positive triangle and refuses its reverse", () => {
    assert.equal(triangulateSolidBoundaryRepresented(a, b, c, undefined, false, Infinity), true);
    assert.equal(triangulateSolidBoundaryRepresented(a, c, b, undefined, false, Infinity), false);
  });

  test("reads each corner in the first corner's cover", () => {
    // (0, -3) lifted one period of 4 stands at (0, 1).
    assert.equal(triangulateSolidBoundaryRepresented(a, b, corner(2, [0, -3], 1), 4, false, Infinity), true);
    assert.equal(triangulateSolidBoundaryRepresented(a, b, corner(2, [0, -3]), 4, false, Infinity), false);
  });

  test("refuses a phase span over the limit", () => {
    assert.equal(triangulateSolidBoundaryRepresented(a, b, c, undefined, false, 0.5), false);
  });

  test("refuses a span over half the period, or of exactly half when indexed", () => {
    assert.equal(triangulateSolidBoundaryRepresented(a, b, c, 1.5, false, Infinity), false);
    assert.equal(triangulateSolidBoundaryRepresented(a, b, c, 2, false, Infinity), true);
    assert.equal(triangulateSolidBoundaryRepresented(a, b, c, 2, true, Infinity), false);
  });
});
