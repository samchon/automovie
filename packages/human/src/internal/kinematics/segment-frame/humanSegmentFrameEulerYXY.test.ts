import type { AutoMovieMatrix3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameEulerYXY } from "./humanSegmentFrameEulerYXY";

describe("humanSegmentFrameEulerYXY", () => {
  test("reads the plane of elevation, a negative elevation and the axial rotation", () => {
    // Ry(90) Rx(-60) Ry(-90), degrees.
    const s: number = Math.sqrt(3) / 2;
    const r: AutoMovieMatrix3Tuple = [
      [0.5, -s, 0],
      [s, 0.5, 0],
      [0, 0, 1],
    ];
    const read: [number, number, number] = humanSegmentFrameEulerYXY(r);
    const expected: [number, number, number] = [Math.PI / 2, -Math.PI / 3, -Math.PI / 2];
    for (const k of [0, 1, 2]) assert.ok(Math.abs(read[k]! - expected[k]!) <= 1e-15, `angle ${k}`);
  });

  test("returns the elevation branch in [-pi, 0] and clamps cos b drift", () => {
    // A raised arm read on either side of the clamp: R[1][1] just past 1 and just past -1.
    const rest: AutoMovieMatrix3Tuple = [
      [1, 0, 0],
      [0, 1 + Number.EPSILON, 0],
      [0, 0, 1],
    ];
    const overhead: AutoMovieMatrix3Tuple = [
      [1, 0, 0],
      [0, -1 - Number.EPSILON, 0],
      [0, 0, -1],
    ];
    assert.ok(humanSegmentFrameEulerYXY(rest)[1] === 0);
    assert.equal(humanSegmentFrameEulerYXY(overhead)[1], -Math.PI);
  });
});
