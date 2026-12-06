import type { AutoMovieMatrix3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameAbout } from "./humanSegmentFrameAbout";

const near = (a: AutoMovieMatrix3Tuple, b: AutoMovieMatrix3Tuple): boolean =>
  a.every((row, i: number): boolean => row.every((x: number, j: number): boolean => Math.abs(x - b[i]![j]!) <= 1e-15));

describe("humanSegmentFrameAbout", () => {
  test("forms right-handed quarter turns about X, Y and Z", () => {
    const expected: AutoMovieMatrix3Tuple[] = [
      [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
      [[0, 0, 1], [0, 1, 0], [-1, 0, 0]],
      [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    ];
    for (const axis of [0, 1, 2] as const)
      assert.ok(near(humanSegmentFrameAbout(axis, Math.PI / 2), expected[axis]!), `axis ${axis}`);
  });

  test("turns Y toward Z about X, Z toward X about Y and X toward Y about Z by the angle", () => {
    const angle: number = 0.4;
    const [c, s]: [number, number] = [Math.cos(angle), Math.sin(angle)];
    const x: AutoMovieMatrix3Tuple = humanSegmentFrameAbout(0, angle);
    const y: AutoMovieMatrix3Tuple = humanSegmentFrameAbout(1, angle);
    const z: AutoMovieMatrix3Tuple = humanSegmentFrameAbout(2, angle);
    assert.deepEqual([x[0][1], x[1][1], x[2][1]], [0, c, s]);
    assert.deepEqual([y[0][2], y[1][2], y[2][2]], [s, 0, c]);
    assert.deepEqual([z[0][0], z[1][0], z[2][0]], [c, s, 0]);
  });
});
