import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { encloseSegmentDistance64 } from "./encloseSegmentDistance64";

describe("encloseSegmentDistance64", () => {
  test("encloses exact distances beside a turned segment and beyond both ends", () => {
    // The segment runs along (1, 2, 2) for a length of 9. The vector (2, 1, -2) stands
    // across it with a length of 3, so every distance here is a whole number.
    const end: AutoMovieVector3Tuple = [3, 6, 6];
    const cases: readonly (readonly [point: AutoMovieVector3Tuple, distance: number])[] = [
      [[1, 2, 2], 0],
      [[3, 3, 0], 3],
      // Nine before the start or behind the end and twelve across: 15.
      [[5, -2, -14], 15],
      [[14, 16, 4], 15],
    ];
    const check = (scale: number, shift: number): void => {
      const place = (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
        p[0] * scale + shift,
        p[1] * scale + shift,
        p[2] * scale + shift,
      ];
      for (const [point, distance] of cases) {
        const [low, high] = encloseSegmentDistance64(place(point), place([0, 0, 0]), place(end), 9 * scale);
        assert.ok(low <= distance * scale && distance * scale <= high, `${point} at ${scale}: ${low}, ${high}`);
        assert.ok(high - low <= 1e-13 * scale * (distance + 9), `${point} at ${scale}: width ${high - low}`);
      }
    };
    for (const exponent of [-1000, 0, 1000]) check(powerOfTwo(exponent), 0);
    // Whole coordinates stay exact at this distance from the origin.
    check(1, powerOfTwo(40));
  });

  test("measures from the start where both ends share a place", () => {
    const [low, high] = encloseSegmentDistance64([4, 5, 1], [1, 1, 1], [1, 1, 1], 0);
    assert.ok(low <= 5 && 5 <= high && high - low <= 1e-12);
  });

  test("leaves the distance open where a length exceeds binary64", () => {
    const far: number = Number.MAX_VALUE;
    assert.deepEqual(encloseSegmentDistance64([0, 1, 0], [-far, 0, 0], [far, 0, 0], Infinity), [0, Infinity]);
  });
});
