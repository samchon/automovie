import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { insidePassageSearch } from "./insidePassageSearch";

const at = (x: number, z: number): IAutoMovieVector3 => ({ x, y: 0, z });
// Counter-clockwise seen with +X right and +Z up the page.
const SQUARE = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];

test("holds a point inside or on the boundary of a counter-clockwise hull", (): void => {
  for (const point of [at(0.5, 0.5), at(0, 0), at(1, 0.5), at(0.25, 1)]) assert.equal(insidePassageSearch(point, SQUARE), true, JSON.stringify(point));
});

test("leaves out a point past any edge", (): void => {
  for (const point of [at(-0.01, 0.5), at(0.5, 1.01), at(2, 2)]) assert.equal(insidePassageSearch(point, SQUARE), false, JSON.stringify(point));
});

test("holds nothing inside a clockwise hull, a segment or a point", (): void => {
  assert.equal(insidePassageSearch(at(0.5, 0.5), [...SQUARE].reverse()), false);
  assert.equal(insidePassageSearch(at(0.5, 0), [at(0, 0), at(1, 0)]), false);
  assert.equal(insidePassageSearch(at(0, 0), [at(0, 0)]), false);
});
