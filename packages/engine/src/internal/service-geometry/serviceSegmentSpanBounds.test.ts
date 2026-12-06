import type { IAutoMovieServiceSegment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { serviceSegmentSpanBounds } from "./serviceSegmentSpanBounds";

void test("encloses each span on its own, padded by the radius, in route order", (): void => {
  const segment = {
    radius: 1,
    route: [
      { x: 0, y: 0, z: 0 },
      { x: 4, y: 0, z: 0 },
      { x: 4, y: -2, z: 0 },
    ],
  } as IAutoMovieServiceSegment;
  assert.deepEqual(serviceSegmentSpanBounds(segment), [
    { min: { x: -1, y: -1, z: -1 }, max: { x: 5, y: 1, z: 1 } },
    { min: { x: 3, y: -3, z: -1 }, max: { x: 5, y: 1, z: 1 } },
  ]);
  assert.deepEqual(serviceSegmentSpanBounds({ radius: 1, route: [{ x: 0, y: 0, z: 0 }] } as IAutoMovieServiceSegment), []);
});
