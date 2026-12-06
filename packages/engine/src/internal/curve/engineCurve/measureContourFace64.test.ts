import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { measureContourFace64 } from "./measureContourFace64";

describe("measureContourFace64", () => {
  test("reads the cross-product length in square millimetres and square metres", () => {
    // Legs 3 mm and 4 mm: |(q - p) x (r - p)| = 12 mm^2 = 1.2e-5 m^2.
    const face = measureContourFace64([1, 1, 1], [4, 1, 1], [1, 5, 1]);
    assert.equal(face.millimetresSquared, 12);
    assert.ok(Math.abs(face.metresSquared - 1.2e-5) < 1e-18);
  });

  test("measures zero for collinear points", () => {
    assert.deepEqual(measureContourFace64([0, 0, 0], [1, 1, 1], [2, 2, 2]), {
      millimetresSquared: 0,
      metresSquared: 0,
    });
  });
});
