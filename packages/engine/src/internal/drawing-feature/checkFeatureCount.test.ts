import type { IAutoMovieDrawingFeature } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { checkFeatureCount } from "./checkFeatureCount";

const feature = (index: number, count: number | null): IAutoMovieDrawingFeature => ({ element: "box", part: null, kind: "vertex", index, count });

void test("passes an index inside an unchanged count", (): void => {
  assert.equal(checkFeatureCount(feature(2, 3), [0, 1, 2], "box", "vertex"), null);
  assert.equal(checkFeatureCount(feature(0, null), [0], "box", "vertex"), null);
});

void test("reports a changed count with the current one", (): void => {
  assert.deepEqual(checkFeatureCount(feature(0, 4), [0, 1, 2], "box", "vertex"), {
    status: "stale",
    point: null,
    direction: null,
    count: 3,
    reason: 'element "box" now has 3 vertex features, but the target was authored against 4',
  });
});

void test("reports a past-the-end, negative or fractional index", (): void => {
  for (const index of [3, -1, 0.5])
    assert.equal(
      checkFeatureCount(feature(index, null), [0, 1, 2], "box", "edge")!.reason,
      `element "box" edge index ${index} is outside its 3 edge features`,
    );
});
