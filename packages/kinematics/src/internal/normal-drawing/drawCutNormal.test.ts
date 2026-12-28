import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readWords } from "../test/readWords";
import { drawCutNormal } from "./drawCutNormal";
import { prepareCutNormal } from "./prepareCutNormal";

describe("Cut normal draw", (): void => {
  test("an uncut draw has mean 0 and variance 1, and is symmetric", (): void => {
    const count: number = 4000;
    const values: readonly number[] = Array.from({ length: count }, (_, index) =>
      drawCutNormal(AutoMovieGeometryMath.seededValue(11, index)),
    );
    const mean: number = values.reduce((sum, one) => sum + one, 0) / count;
    const second: number = values.reduce((sum, one) => sum + one * one, 0) / count;
    assert.ok(Math.abs(mean) < 4 / Math.sqrt(count));
    assert.ok(Math.abs(second - 1) < 4 * Math.sqrt(2 / count));
    assert.ok(Math.abs(drawCutNormal(0.25) + drawCutNormal(0.75)) < 1e-12);
    const first = drawCutNormal(0);
    assert.ok(first > -9 && first < -8);
    assert.equal(drawCutNormal(1 - Number.EPSILON / 2), -first);
    assert.equal(drawCutNormal(0.5, 2, 2), 2);
  });

  test("a cut draw stays inside its bounds with the truncated variance and no pile-up", (): void => {
    const count: number = 2000;
    const bound: number = 2;
    const values: readonly number[] = Array.from({ length: count }, (_, index) =>
      drawCutNormal(AutoMovieGeometryMath.seededValue(23, index), -bound, bound),
    );
    assert.ok(values.every((one) => one >= -bound && one <= bound));
    assert.ok(values.filter((one) => Math.abs(one) === bound).length === 0);
    const mean: number = values.reduce((sum, one) => sum + one, 0) / count;
    const spread: number = Math.sqrt(
      values.reduce((sum, one) => sum + (one - mean) * (one - mean), 0) / count,
    );
    const expected: number = Math.sqrt(
      1 - (4 * AutoMovieGeometryMath.exp(-2)) / Math.sqrt(2 * Math.PI) / 0.9544997361036416,
    );
    assert.ok(Math.abs(mean) < (4 * expected) / Math.sqrt(count));
    assert.ok(Math.abs(spread - expected) < (4 * expected) / Math.sqrt(2 * count));
  });

  test("asymmetric bounds stay within the stated interval", (): void => {
    const values: readonly number[] = Array.from({ length: 200 }, (_, index) =>
      drawCutNormal(AutoMovieGeometryMath.seededValue(37, index), -0.5, 1.5),
    );
    assert.ok(values.every((one) => one >= -0.5 && one <= 1.5));
    assert.ok(Math.min(...values) < 0 && Math.max(...values) > 1);
  });

  test("prepareCutNormal matches drawCutNormal bit-for-bit and evaluates tail bounds once", (): void => {
    const bounds: readonly (readonly [number, number])[] = [
      [-Infinity, Infinity],
      [-2, 2],
      [-0.5, 1.5],
      [1, 3],
      [-3, -1],
      [0, 2],
      [-2, 0],
      [2, 2],
    ];
    for (const [least, most] of bounds) {
      const prepared = prepareCutNormal(least, most);
      for (const u of [0, 0.1, 0.5, 0.9, 1 - Number.EPSILON / 2])
        assert.ok(Object.is(prepared(u), drawCutNormal(u, least, most)));
    }
    // Each exponential reads the words of its argument once, so the words count the exponentials.
    const { value: drawTwo, words: setup } = readWords(() => prepareCutNormal(-2, 2));
    // Symmetric bounds [-2, 2] evaluate upperTail(2) once at setup.
    assert.deepEqual(setup, [-2]);
    const draws: readonly number[] = Array.from({ length: 20 }, (_, i) =>
      AutoMovieGeometryMath.seededValue(41, i),
    );
    const prepared = readWords(() => draws.map((u) => drawTwo(u)));
    const uncached = readWords(() => draws.map((u) => drawCutNormal(u, -2, 2)));
    assert.deepEqual(prepared.value, uncached.value);
    assert.ok(prepared.words.length >= draws.length);
    assert.equal(uncached.words.length - prepared.words.length, draws.length);
    // Acklam rational approximation + 1 Halley step uses ~1 exp per central draw (old place=0 Newton used ~90+ words).
    assert.ok(
      prepared.words.length <= draws.length + 4,
      `expected <= ${draws.length + 4} word reads for 20 draws, got ${prepared.words.length}`,
    );
    // Deep-tail positive control: draw = 0 (x ≈ -8.22) uses <= 3 word reads (1 log + 1 exp) instead of ~16 Newton exp calls.
    const deep = readWords(() => drawCutNormal(0));
    assert.ok(deep.value > -9 && deep.value < -8);
    assert.ok(deep.words.length <= 3, `expected <= 3 word reads for deep tail, got ${deep.words.length}`);
  });
});
