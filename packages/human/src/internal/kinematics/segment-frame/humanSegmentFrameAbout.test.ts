import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieMatrix3Tuple } from "@automovie/interface";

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
});
