import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { canonicalPatternPolygon } from "./canonicalPatternPolygon";
import { patternPolygonArea } from "./patternPolygonArea";

void test("returns the convex outline's corners with its area kept", (): void => {
  const square = [{ u: 0, v: 0 }, { u: 2, v: 0 }, { u: 2, v: 2 }, { u: 0, v: 2 }];
  const hull = canonicalPatternPolygon(square, "zone");
  assert.equal(hull.length, 4);
  assert.equal(patternPolygonArea(hull), 4);
});

void test("refuses fewer than three non-collinear points and a concave outline", (): void => {
  assert.throws(() => canonicalPatternPolygon([{ u: 0, v: 0 }, { u: 1, v: 0 }, { u: 2, v: 0 }], "zone"), /zone needs at least three non-collinear points/);
  assert.throws(
    () => canonicalPatternPolygon([{ u: 0, v: 0 }, { u: 2, v: 0 }, { u: 1, v: 0.5 }, { u: 2, v: 2 }, { u: 0, v: 2 }], "zone"),
    /zone must be convex and contain no interior points/,
  );
});
