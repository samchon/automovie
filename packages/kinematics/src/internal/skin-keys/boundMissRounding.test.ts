import { nclose } from "@automovie/config";
import { AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { boundMissRounding } from "./boundMissRounding";

describe("boundMissRounding", (): void => {
  const miss = AutoMovieGeometrySkinKeys.prepareMiss(Int32Array.of(0, 1), 3, Float64Array.of(0.001, 0.004, 0.002));

  test("covers the miss of a surface from the line between itself and itself", (): void => {
    // The correction and the shift of the vertex 0 nearly cancel, so only their sizes tell the rounding.
    const surface = {
      corrected: Float32Array.of(0.1, -0.7, 0.3, 1 / 3, 0.01, -1 / 7), unit: 1,
      vertices: Int32Array.of(0, 2), shifts: Float64Array.of(-0.1, 0.7, -0.3, 0.123, -1e-9, 0.9),
    };
    const bound: number = boundMissRounding(miss, surface);
    for (let share: number = 0; share <= 1; share += 1 / 97)
      assert.ok(miss(surface, surface, share, surface) <= bound, `${share}`);
    // It stays far below the limits themselves.
    assert.ok(bound < 1e-9);
  });

  test("grows with the greatest displacement in shares of its limit", (): void => {
    const at = (vertex: number, shift: number): number => boundMissRounding(miss, {
      corrected: new Float32Array(0), unit: 0, vertices: Int32Array.of(vertex), shifts: Float64Array.of(shift, 0, 0),
    });
    assert.ok(nclose(at(1, 0.08) / Number.EPSILON, 160, 1e-9));
    assert.ok(nclose(at(2, 0.08) / Number.EPSILON, 320, 1e-9));
    assert.equal(at(0, 0), 0);
  });
});
