import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { patternPolygonArea } from "./patternPolygonArea";

void test("returns the unsigned shoelace area in either winding", (): void => {
  const triangle = [{ u: 0, v: 0 }, { u: 4, v: 0 }, { u: 0, v: 3 }];
  assert.equal(patternPolygonArea(triangle), 6);
  assert.equal(patternPolygonArea([...triangle].reverse()), 6);
  assert.equal(patternPolygonArea([]), 0);
});
