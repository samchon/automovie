import type { IAutoMovieServiceSegment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { serviceSegmentBounds } from "./serviceSegmentBounds";

void test("encloses the whole route padded by the radius", (): void => {
  const segment = {
    id: "s",
    radius: 0.5,
    route: [
      { x: 0, y: 2, z: 1 },
      { x: 4, y: -1, z: 1 },
      { x: 3, y: 0, z: 6 },
    ],
  } as IAutoMovieServiceSegment;
  assert.deepEqual(serviceSegmentBounds(segment), { min: { x: -0.5, y: -1.5, z: 0.5 }, max: { x: 4.5, y: 2.5, z: 6.5 } });
});

void test("refuses a route without points", (): void => {
  assert.throws(
    () => serviceSegmentBounds({ id: "s", radius: 1, route: [] } as unknown as IAutoMovieServiceSegment),
    /service segment "s" has no route to take a bound from/,
  );
});
