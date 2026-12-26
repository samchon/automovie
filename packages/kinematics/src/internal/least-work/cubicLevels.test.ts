import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { cubicLevels } from "./cubicLevels";

/** Cubics that rise, fall, turn within the piece, turn beyond it and stand. */
const CUBICS: readonly (readonly [number, number, number, number])[] = [
  [0, 1, 0, 0], [2, -3, 0, 0], [0, 4, -4, 0], [1, 0, 3, -2], [0, 6, -15, 10], [-5, 0.1, 0.1, 0.1], [3, 0, 0, 0],
];

test("a level is listed wherever the cubic passes it, and only there", (): void => {
  const { cubicValue } = AutoMovieGeometryCubicPieceOperations;
  const met: Set<number> = new Set();
  for (const seconds of [0.25, 1, 4])
    for (const cubic of CUBICS) {
      // The piece stands behind another one in its curve.
      const coefficients: Float64Array = Float64Array.of(9, 9, 9, 9, ...cubic);
      const at = (second: number): number => cubicValue(coefficients, 4, second);
      const count: number = 2_000;
      for (const level of [-6, -4.99, -1, 0.37, 0.9, 1.5, 2.99, 3.01, 40]) {
        const found: readonly number[] = cubicLevels(coefficients, seconds, level, 4);
        met.add(found.length);
        const slope: number = Math.abs(cubic[1]) + 2 * Math.abs(cubic[2]) * seconds + 3 * Math.abs(cubic[3]) * seconds ** 2;
        for (const second of found) assert.ok(second > 0 && second < seconds && Math.abs(at(second) - level) < 1e-6 * (1 + slope));
        // Whoever changes the side between two near seconds passes the level between them.
        for (let step: number = 1; step <= count; ++step) {
          const [from, to] = [((step - 1) * seconds) / count, (step * seconds) / count];
          if ((at(from) - level) * (at(to) - level) >= 0) continue;
          assert.ok(found.some((second) => second >= from - 1e-6 && second <= to + 1e-6), `${cubic.join()} passes ${level} between ${from} and ${to}`);
        }
      }
    }
  // Some levels are never met, and some are met once and more than once.
  assert.ok(met.has(0) && met.has(1) && met.has(2));
});

test("a turn that only touches the level is listed", (): void => {
  // It rises to 1 at half a second and falls again.
  const found: readonly number[] = cubicLevels(Float64Array.of(0, 4, -4, 0), 1, 1);
  assert.deepEqual(found, [0.5]);
  assert.deepEqual(cubicLevels(Float64Array.of(0, 4, -4, 0), 1, 1.001), []);
});
