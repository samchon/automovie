import type { IAutoMoviePatternPlacement } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { bucketKey } from "./bucketKey";

function at(u: number, v: number): IAutoMoviePatternPlacement {
  return { center: { u, v } } as IAutoMoviePatternPlacement;
}

void test("floors the centre into whole cells and offsets by neighbour cells", (): void => {
  assert.equal(bucketKey(at(2.5, -0.5), 1, 0, 0), "2,-1");
  assert.equal(bucketKey(at(2.5, -0.5), 1, -1, 1), "1,0");
  assert.equal(bucketKey(at(3.9, 4), 2, 0, 0), "1,2");
});
