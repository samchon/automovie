import assert from "node:assert/strict";
import { test } from "vitest";

import { bowTurn } from "./bowTurn";

test("the bow of a quarter turn keeps its rate and its acceleration through every inner second", (): void => {
  const half: number = Math.sqrt(0.5);
  const from: Float64Array = Float64Array.of(0, 0, 0, 1);
  const to: Float64Array = Float64Array.of(0, 0, half, half);
  const way: Float64Array = to.map((value, c) => value - from[c]!);
  const terms = [{ times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 0.5, 0, 0), sizes: way }];
  const bows = bowTurn(terms, 0, 2, from, to);
  assert.equal(bows.length, 2);
  for (const { times, coefficients } of bows) {
    const pieces: number = times.length - 1;
    for (let piece: number = 0; piece < pieces; ++piece) {
      const h: number = times[piece + 1]! - times[piece]!;
      const [a, b, c, d] = coefficients.subarray(4 * piece, 4 * piece + 4) as unknown as readonly [number, number, number, number];
      const end: readonly number[] = [a + h * (b + h * (c + h * d)), b + h * (2 * c + 3 * h * d), c + 3 * h * d];
      // The rates of both ends are 0 and those between are chosen so that the acceleration does not jump.
      const next: readonly number[] = piece + 1 < pieces ? [...coefficients.subarray(4 * piece + 4, 4 * piece + 7)] : [0, 0];
      next.forEach((value, order) => assert.ok(Math.abs(value - end[order]!) <= 1e-12, `piece ${piece}, order ${order}: ${end[order]} and ${value}`));
      if (piece === 0) assert.ok(Math.abs(a) + Math.abs(b) <= 1e-12);
    }
  }
  // Half of an even quarter turn is an eighth turn, whose half angle has the sine sin(22.5°).
  const middle: number = 0.5 * way[2]! + bows.reduce((sum, { coefficients, sizes }) => sum + coefficients[4 * 6]! * sizes[2]!, 0);
  assert.ok(Math.abs(middle - Math.sqrt((1 - half) / 2)) <= 1e-12, String(middle));
});
