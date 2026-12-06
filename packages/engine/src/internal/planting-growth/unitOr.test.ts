import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { unitOr } from "./unitOr";

test("normalizes a vector of nonzero length", () => {
  assert.deepEqual(unitOr({ x: 3, y: 0, z: 4 }, { x: 0, y: 1, z: 0 }), {
    x: 0.6,
    y: 0,
    z: 0.8,
  });
});

test("returns the fallback itself for a zero vector", () => {
  const fallback: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  assert.equal(unitOr({ x: 0, y: 0, z: 0 }, fallback), fallback);
});
