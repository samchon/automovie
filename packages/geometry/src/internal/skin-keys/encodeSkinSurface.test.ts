import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISkinSurface } from "./ISkinSurface";
import { decodeSkinSurface } from "./decodeSkinSurface";
import { encodeSkinSurface } from "./encodeSkinSurface";

describe("encodeSkinSurface", (): void => {
  const surface: ISkinSurface = {
    corrected: Int16Array.of(3, -4, 32_767),
    unit: 1 / 3,
    shading: Int16Array.of(1, 2, -3),
    offsets: Float64Array.of(1, 2, 3),
    vertices: Int32Array.of(7),
    shifts: Float64Array.of(0.1, -0, 1e-300),
    shaded: Int32Array.of(5),
    turns: Float32Array.of(0.5, 0.25, -1),
  };

  test("keeps every number but what shading reads", (): void => {
    assert.deepEqual(decodeSkinSurface(encodeSkinSurface(surface)), { ...surface, offsets: null });
  });

  test("refuses bytes of another length", (): void => {
    assert.throws((): unknown => decodeSkinSurface(encodeSkinSurface(surface).subarray(0, 60)), /length/u);
  });
});
