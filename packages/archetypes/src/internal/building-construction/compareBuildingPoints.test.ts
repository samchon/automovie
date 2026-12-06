import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compareBuildingPoints } from "./compareBuildingPoints";

test("orders by X, then by planar Y", (): void => {
  const points: IAutoMovieProfilePoint[] = [
    { x: 2, y: 0 },
    { x: 1, y: 3 },
    { x: 1, y: -1 },
    { x: 0, y: 5 },
  ];
  assert.deepEqual(points.slice().sort(compareBuildingPoints), [
    { x: 0, y: 5 },
    { x: 1, y: -1 },
    { x: 1, y: 3 },
    { x: 2, y: 0 },
  ]);
});

test("is antisymmetric and zero only for equal points", (): void => {
  const a: IAutoMovieProfilePoint = { x: 1, y: 2 };
  const b: IAutoMovieProfilePoint = { x: 1, y: 4 };
  assert.equal(Math.sign(compareBuildingPoints(a, b)), -Math.sign(compareBuildingPoints(b, a)));
  assert.equal(compareBuildingPoints(a, { x: 1, y: 2 }), 0);
});
