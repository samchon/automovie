import type { IAutoMoviePhysicalShapeBox } from "@automovie/interface";

import { ORIGIN } from "../reference-frames/ORIGIN";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanPinchExtent } from "./humanPinchExtent";

describe("humanPinchExtent", () => {
  const box: IAutoMoviePhysicalShapeBox = {
    kind: "box",
    id: "phone",
    material: "plastic",
    transform: ORIGIN,
    halfExtents: { x: 0.03, y: 0.07, z: 0.004 },
  };

  test("is the box's half-width along an axis it is aligned to", () => {
    assert.equal(humanPinchExtent(box, { x: 1, y: 0, z: 0 }), 0.03);
    assert.equal(humanPinchExtent(box, { x: 0, y: -1, z: 0 }), 0.07);
    assert.equal(humanPinchExtent(box, { x: 0, y: 0, z: 1 }), 0.004);
  });

  test("is the support distance |h . |d|| along an oblique direction, reaching a corner on the diagonal", () => {
    const d: number = Math.SQRT1_2;
    assert.ok(Math.abs(humanPinchExtent(box, { x: d, y: -d, z: 0 }) - (0.03 + 0.07) * d) < 1e-15);
  });
});
