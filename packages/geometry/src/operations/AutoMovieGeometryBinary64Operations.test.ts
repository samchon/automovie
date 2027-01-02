import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  cosBinary64,
  sinBinary64,
} from "../internal/binary64/binary64Operations";
import * as AutoMovieGeometryBinary64Operations from "./AutoMovieGeometryBinary64Operations";

describe("AutoMovieGeometryBinary64Operations.writeSineCosine", (): void => {
  test("matches sinBinary64 and cosBinary64 bit-for-bit across all quadrants, large angles, signed zero, subnormals and non-finite inputs", (): void => {
    const angles: readonly number[] = [
      0,
      -0,
      Number.MIN_VALUE,
      -Number.MIN_VALUE,
      1e-300,
      -1e-300,
      1e-8,
      -1e-8,
      Math.PI / 6,
      Math.PI / 4,
      Math.PI / 2,
      Math.PI,
      1.5 * Math.PI,
      2 * Math.PI,
      -Math.PI / 2,
      -Math.PI,
      // Worst-case binary64 angle near a multiple of pi/2 (J.-M. Muller, section 9.3.2).
      6381956970095103 * 2 ** 797,
      -6381956970095103 * 2 ** 797,
      1e20,
      -1e20,
      1e100,
      -1e100,
      Infinity,
      -Infinity,
      NaN,
      ...Array.from({ length: 120 }, (_, i: number): number => (i - 60) * 0.3719),
    ];

    const buffer: Float64Array = new Float64Array([11, -22, 33, -44, 55]);
    for (const angle of angles) {
      AutoMovieGeometryBinary64Operations.writeSineCosine(angle, buffer, 2);
      const expectedSin: number = sinBinary64(angle);
      const expectedCos: number = cosBinary64(angle);
      assert.ok(
        Object.is(buffer[2], expectedSin),
        `sine mismatch at ${angle}: got ${buffer[2]}, expected ${expectedSin}`,
      );
      assert.ok(
        Object.is(buffer[3], expectedCos),
        `cosine mismatch at ${angle}: got ${buffer[3]}, expected ${expectedCos}`,
      );
      // Neighboring slots must never be overwritten.
      assert.equal(buffer[0], 11);
      assert.equal(buffer[1], -22);
      assert.equal(buffer[4], 55);
    }
  });

  test("preserves Pythagorean unit identity and writes both slots cleanly after prior non-finite and finite calls", (): void => {
    const out: Float64Array = new Float64Array(4);
    AutoMovieGeometryBinary64Operations.writeSineCosine(Infinity, out, 0);
    assert.ok(Number.isNaN(out[0]) && Number.isNaN(out[1]));

    AutoMovieGeometryBinary64Operations.writeSineCosine(-0, out, 0);
    assert.ok(Object.is(out[0], -0));
    assert.ok(Object.is(out[1], 1));

    for (const angle of [0.123456789, 2.345678901, -4.567890123, 123456.789]) {
      AutoMovieGeometryBinary64Operations.writeSineCosine(angle, out, 1);
      const s: number = out[1]!;
      const c: number = out[2]!;
      assert.ok(Math.abs(s * s + c * c - 1) <= 2 * Number.EPSILON);
      assert.ok(Object.is(s, sinBinary64(angle)));
      assert.ok(Object.is(c, cosBinary64(angle)));
    }
  });
});

test("upperDiv separates exact finite endpoints from overflowing quotients", () => {
  const { upperDiv } = AutoMovieGeometryBinary64Operations;
  const max = Number.MAX_VALUE;
  assert.equal(upperDiv(max, 1), max);
  assert.equal(upperDiv(max / 2, 0.5), max);
  assert.equal(upperDiv(max, 1 - Number.EPSILON / 2), Infinity);
  assert.equal(upperDiv(Number.MIN_VALUE, 2), Number.MIN_VALUE);
  assert.equal(upperDiv(-0, 2), 0);
});
