import type { IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mitrePassageSearch } from "./mitrePassageSearch";

// A nearly straight fold 2^-20 m deep in the hull's near edge.
const SAG: number = 2 ** -20;
const HULL: IAutoMovieVector3[] = [
  { x: 0, y: 0, z: 0 },
  { x: 2, y: 0, z: -SAG },
  { x: 4, y: 0, z: 0 },
  { x: 4, y: 0, z: 3 },
  { x: 0, y: 0, z: 3 },
];

test("grows a shallow convex corner outward by the distance from either incident edge", (): void => {
  const grown = mitrePassageSearch(HULL, 0.25);
  assert.ok(vclose(grown[1]!, { x: 2, y: 0, z: -SAG - 0.25 * Math.hypot(1, SAG / 2) }, 1e-12), JSON.stringify(grown[1]));
});

test("grows a point into a square and a segment into a rectangle", (): void => {
  const point: IAutoMovieVector3 = { x: 2, y: 0, z: 3 };
  const square = mitrePassageSearch([point], 0.25);
  const rectangle = mitrePassageSearch([point, { x: 3, y: 0, z: 3 }], 0.25);
  assert.equal(square.length, 4);
  assert.equal(rectangle.length, 4);
  assert.ok(vclose(square[0]!, { x: 1.75, y: 0, z: 2.75 }, 1e-12));
  assert.ok(vclose(square[2]!, { x: 2.25, y: 0, z: 3.25 }, 1e-12));
  assert.ok(vclose(rectangle[0]!, { x: 1.75, y: 0, z: 2.75 }, 1e-12));
  assert.ok(vclose(rectangle[2]!, { x: 3.25, y: 0, z: 3.25 }, 1e-12));
});

test("keeps every corner at zero distance", (): void => {
  const unchanged = mitrePassageSearch(HULL, 0);
  assert.equal(unchanged.length, HULL.length);
  for (const [i, vertex] of unchanged.entries()) assert.ok(vclose(vertex, HULL[i]!, 1e-12));
});
