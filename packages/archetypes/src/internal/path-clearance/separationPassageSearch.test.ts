import type { IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { separationPassageSearch } from "./separationPassageSearch";

const SQUARE: IAutoMovieVector3[] = [
  { x: 0, y: 0, z: 0 },
  { x: 1, y: 0, z: 0 },
  { x: 1, y: 0, z: 1 },
  { x: 0, y: 0, z: 1 },
];

test("finds no separation for a point inside a square in either operand order", (): void => {
  const inside: IAutoMovieVector3[] = [{ x: 1 / 2, y: 0, z: 1 / 2 }];
  assert.equal(separationPassageSearch(SQUARE, inside), 0);
  assert.equal(separationPassageSearch(inside, SQUARE), 0);
});

test("measures a point a unit beyond the corner on each axis at root two", (): void => {
  // Two exact unit differences and one square root.
  assert.ok(nclose(separationPassageSearch(SQUARE, [{ x: 2, y: 0, z: 2 }]), Math.SQRT2, 4 * Number.EPSILON));
});
