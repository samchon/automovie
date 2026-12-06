import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { subjectPlacedBounds } from "./subjectPlacedBounds";

const QUARTER_Y = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

describe("subjectPlacedBounds", () => {
  test("bounds the points after scale, turn and translation", () => {
    // Scale 2 then a quarter turn about +y (x -> -z, z -> x), then +10 on x.
    const box = subjectPlacedBounds(
      [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0.5 }],
      { translation: { x: 10, y: 0, z: 0 }, rotation: QUARTER_Y, scale: { x: 2, y: 2, z: 2 } },
    );
    assert.ok(box !== null);
    const expected = { min: { x: 10, y: 0, z: -2 }, max: { x: 11, y: 2, z: 0 } };
    for (const corner of ["min", "max"] as const)
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(Math.abs(box[corner][axis] - expected[corner][axis]) < 1e-12, corner + axis);
  });

  test("answers null for no points", () => {
    assert.equal(subjectPlacedBounds([], { translation: { x: 0, y: 0, z: 0 }, rotation: QUARTER_Y, scale: { x: 1, y: 1, z: 1 } }), null);
  });
});
