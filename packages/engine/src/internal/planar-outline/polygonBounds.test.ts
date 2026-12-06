
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { polygonBounds } from "./polygonBounds";

void test("returns the componentwise extremes of every vertex", (): void => {
  assert.deepEqual(
    polygonBounds([{ x: 1, y: -2 }, { x: -3, y: 4 }, { x: 5, y: 0 }]),
    { min: { x: -3, y: -2 }, max: { x: 5, y: 4 } },
  );
});

void test("returns the empty box for no vertices", (): void => {
  assert.deepEqual(polygonBounds([]), {
    min: { x: Infinity, y: Infinity },
    max: { x: -Infinity, y: -Infinity },
  });
});
