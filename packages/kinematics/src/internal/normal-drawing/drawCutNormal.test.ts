import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { drawCutNormal } from "./drawCutNormal";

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
});
