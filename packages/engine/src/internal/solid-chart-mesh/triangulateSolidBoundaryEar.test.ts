import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { ITriangulateSolidBoundaryCorner } from "./ITriangulateSolidBoundaryCorner";
import { triangulateSolidBoundaryEar } from "./triangulateSolidBoundaryEar";

describe("triangulateSolidBoundaryEar", () => {
  const corner = (id: number, point: AutoMovieVector2Tuple): ITriangulateSolidBoundaryCorner => ({ id, lift: 0, point, original: point });
  const square: ITriangulateSolidBoundaryCorner[] = [corner(0, [0, 0]), corner(1, [1, 0]), corner(2, [1, 1]), corner(3, [0, 1])];
  const none: ReadonlyMap<string, number> = new Map();

  test("admits a convex corner whose triangle holds no other boundary point", () => {
    assert.equal(triangulateSolidBoundaryEar(square, [0, 1, 2, 3], 1, undefined, none, false, Infinity, undefined), true);
  });

  test("refuses a reflex corner", () => {
    const notch: ITriangulateSolidBoundaryCorner[] = [corner(0, [0, 0]), corner(1, [2, 0]), corner(2, [1, 0.5]), corner(3, [2, 2])];
    assert.equal(triangulateSolidBoundaryEar(notch, [0, 1, 2, 3], 2, undefined, none, false, Infinity, undefined), false);
  });

  test("refuses a triangle that holds another boundary point", () => {
    const holed: ITriangulateSolidBoundaryCorner[] = [corner(0, [0, 0]), corner(1, [4, 0]), corner(2, [0, 4]), corner(3, [1, 1])];
    assert.equal(triangulateSolidBoundaryEar(holed, [0, 1, 2, 3], 1, undefined, none, false, Infinity, undefined), false);
  });

  test("refuses a triangle with a repeated vertex", () => {
    const repeated: ITriangulateSolidBoundaryCorner[] = [corner(0, [0, 0]), corner(1, [1, 0]), corner(0, [1, 1])];
    assert.equal(triangulateSolidBoundaryEar(repeated, [0, 1, 2], 1, undefined, none, false, Infinity, undefined), false);
  });

  test("refuses a phase span over the limit or half the period", () => {
    assert.equal(triangulateSolidBoundaryEar(square, [0, 1, 2, 3], 1, undefined, none, false, 0.5, undefined), false);
    assert.equal(triangulateSolidBoundaryEar(square, [0, 1, 2, 3], 1, 1.5, none, false, Infinity, undefined), false);
    assert.equal(triangulateSolidBoundaryEar(square, [0, 1, 2, 3], 1, 2, none, true, Infinity, undefined), false);
  });

  test("refuses a diagonal already occupied unless linked at the same turn", () => {
    const occupied: ReadonlySet<string> = new Set(["0/2"]);
    assert.equal(triangulateSolidBoundaryEar(square, [0, 1, 2, 3], 1, undefined, none, false, Infinity, occupied), false);
    assert.equal(triangulateSolidBoundaryEar(square, [0, 1, 2, 3], 1, undefined, new Map([["0/2", 0]]), false, Infinity, occupied), true);
    assert.equal(triangulateSolidBoundaryEar(square, [0, 1, 2, 3], 1, undefined, new Map([["0/2", 1]]), false, Infinity, undefined), false);
  });
});
