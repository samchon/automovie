import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { insideOrOnTriangle } from "./insideOrOnTriangle";

const a = { x: 0, y: 0 };
const b = { x: 4, y: 0 };
const c = { x: 0, y: 4 };

describe("insideOrOnTriangle", () => {
  test("accepts interior, edge and corner points of a counter-clockwise triangle", () => {
    assert.equal(insideOrOnTriangle(a, b, c, { x: 1, y: 1 }), true);
    assert.equal(insideOrOnTriangle(a, b, c, { x: 2, y: 0 }), true);
    assert.equal(insideOrOnTriangle(a, b, c, { x: 2, y: 2 }), true);
    assert.equal(insideOrOnTriangle(a, b, c, b), true);
  });

  test("rejects points outside by more than the planar tolerance", () => {
    assert.equal(insideOrOnTriangle(a, b, c, { x: 3, y: 3 }), false);
    assert.equal(insideOrOnTriangle(a, b, c, { x: 1, y: -1e-6 }), false);
  });
});
