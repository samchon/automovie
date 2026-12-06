import type { AutoMovieMatrix3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameCardanZXY } from "./humanSegmentFrameCardanZXY";

describe("humanSegmentFrameCardanZXY", () => {
  test("reads flexion, the floating-axis angle and axial rotation in that order", () => {
    // Rz(90) Rx(30) Ry(-90), degrees.
    const c: number = Math.sqrt(3) / 2;
    const r: AutoMovieMatrix3Tuple = [
      [0.5, -c, 0],
      [0, 0, -1],
      [c, 0.5, 0],
    ];
    const read: [number, number, number] = humanSegmentFrameCardanZXY(r);
    const expected: [number, number, number] = [Math.PI / 2, Math.PI / 6, -Math.PI / 2];
    for (const k of [0, 1, 2]) assert.ok(Math.abs(read[k]! - expected[k]!) <= 1e-15, `angle ${k}`);
  });

  test("clamps sin b drift past either right angle", () => {
    const above: AutoMovieMatrix3Tuple = [
      [1, 0, 0],
      [0, 0, -1],
      [0, 1 + Number.EPSILON, 0],
    ];
    const below: AutoMovieMatrix3Tuple = [
      [1, 0, 0],
      [0, 0, 1],
      [0, -1 - Number.EPSILON, 0],
    ];
    assert.equal(humanSegmentFrameCardanZXY(above)[1], Math.PI / 2);
    assert.equal(humanSegmentFrameCardanZXY(below)[1], -Math.PI / 2);
  });
});
