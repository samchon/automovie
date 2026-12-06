import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { clipPatternPolygon } from "./clipPatternPolygon";
import { patternPolygonArea } from "./patternPolygonArea";

void test("keeps the part of the subject inside the clipper", (): void => {
  const square = [{ u: 0, v: 0 }, { u: 2, v: 0 }, { u: 2, v: 2 }, { u: 0, v: 2 }];
  const half = [{ u: 1, v: -1 }, { u: 3, v: -1 }, { u: 3, v: 3 }, { u: 1, v: 3 }];
  const clipped = clipPatternPolygon(square, half);
  assert.ok(Math.abs(patternPolygonArea(clipped) - 2) < 1e-12);
  for (const point of clipped) assert.ok(point.u >= 1 - 1e-12 && point.u <= 2 + 1e-12);
});
