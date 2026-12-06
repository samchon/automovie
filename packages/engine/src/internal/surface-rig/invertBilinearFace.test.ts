import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { invertBilinearFace } from "./invertBilinearFace";

describe("invertBilinearFace", () => {
  test("inverts a rectangle's affine chart exactly", () => {
    const rectangle = [
      { s: 0, t: 0 },
      { s: 2, t: 0 },
      { s: 2, t: 4 },
      { s: 0, t: 4 },
    ];
    // s = 2u and t = 4v.
    assert.deepEqual(invertBilinearFace(rectangle, 0.5, 3, 1, 1), {
      u: 0.25,
      v: 0.75,
    });
  });

  test("inverts a non-affine quad to the coordinates that produced the point", () => {
    const quad = [
      { s: 0, t: 0 },
      { s: 1, t: 0 },
      { s: 1, t: 1 },
      { s: 0, t: 2 },
    ];
    // At u = 0.25, v = 0.5: s = 0.25 and t = 0.5 * 0.25 + 0.5 * 0.75 * 2 = 0.875.
    const found = invertBilinearFace(quad, 0.25, 0.875, 1, 1);
    assert.ok(found !== null);
    assert.ok(Math.abs(found.u - 0.25) <= 1e-12);
    assert.ok(Math.abs(found.v - 0.5) <= 1e-12);
  });

  test("refuses a point outside the face", () => {
    const rectangle = [
      { s: 0, t: 0 },
      { s: 2, t: 0 },
      { s: 2, t: 4 },
      { s: 0, t: 4 },
    ];
    // s = 3 needs u = 1.5.
    assert.equal(invertBilinearFace(rectangle, 3, 1, 1, 1), null);
  });

  test("refuses a collapsed face and a folded one", () => {
    const line = [
      { s: 0, t: 0 },
      { s: 1, t: 0 },
      { s: 2, t: 0 },
      { s: 3, t: 0 },
    ];
    assert.equal(invertBilinearFace(line, 1, 0, 1, 1), null);
    // A bow tie: its corner determinants change sign.
    const folded = [
      { s: 0, t: 0 },
      { s: 1, t: 0 },
      { s: 0, t: 1 },
      { s: 1, t: 1 },
    ];
    assert.equal(invertBilinearFace(folded, 0.5, 0.25, 1, 1), null);
  });
});
