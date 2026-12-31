import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { shortestDegrees } from "./shortestDegrees";

describe("shortestDegrees", () => {
  test("wraps into (-180, 180] and reads a half turn either way as +180", () => {
    assert.deepEqual([190, -190, 540, 180, -180].map(shortestDegrees), [-170, 170, 180, 180, 180]);
  });
});

test("both degree intervals keep small offsets and the full residue of large rotations", () => {
  const angles = [2 ** 61, -(2 ** 61), Number.MAX_VALUE, -Number.MAX_VALUE];
  const residuals = angles.map((angle) => {
    const turn = Number(BigInt(angle) % 360n);
    return turn > 180 ? turn - 360 : turn < -180 ? turn + 360 : turn;
  });
  const small = [Number.MIN_VALUE, -Number.MIN_VALUE, 0.1, -0.1];
  for (const [wrap, half] of [
    [AutoMovieGeometryMath.wrapDegrees, -180],
    [AutoMovieGeometryMath.shortestDegrees, 180],
  ] as const) {
    assert.deepEqual([...angles, ...small, -360, 180, -180].map(wrap),
      [...residuals, ...small, 0, half, half]);
  }
});
