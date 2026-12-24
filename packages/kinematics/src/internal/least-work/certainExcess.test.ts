import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { certainExcess } from "./certainExcess";
import { cubicDerivative } from "./cubicDerivative";

/** Numbers from 0 to 1 that follow from a seed. */
function drawing(seed: number): () => number {
  let state: number = seed;
  return () => (state = (state * 48271) % 2147483647) / 2147483647;
}

/** The cubic through two values with their rates. */
function join(q0: number, v0: number, q1: number, v1: number, h: number): Float64Array {
  const [slope, h2]: readonly [number, number] = [(q1 - q0) / h, h * h];
  return Float64Array.of(q0, v0, (3 * slope - 2 * v0 - v1) / h, (v0 + v1 - 2 * slope) / h2);
}

/** Greatest size of the speed or the acceleration of a cubic. */
function greatest(curve: Float64Array, seconds: number, order: 1 | 2): number {
  const { least, greatest: most } = AutoMovieGeometryCubicPieceOperations.cubicRange(cubicDerivative(curve, order), 0, 0, seconds);
  return Math.max(-least, most);
}

describe("What every way between two poses passes for certain", (): void => {
  test("a turn from rest to rest has a mean of a third of the greatest acceleration of its cubic", (): void => {
    const curve: Float64Array = join(0, 0, 10, 0, 2);
    assert.ok(Math.abs(greatest(curve, 2, 2) - 15) < 1e-12);
    assert.ok(Math.abs(certainExcess(cubicDerivative(curve, 2), 2, 2, 4) - 1) < 1e-12);
    // Below its greatest value and above its mean a further knot helps, so nothing is certain.
    assert.equal(certainExcess(cubicDerivative(curve, 2), 2, 2, 5.001), 0);
    assert.ok(Math.abs(certainExcess(cubicDerivative(curve, 1), 2, 1, 4) - 1) < 1e-12);
    assert.equal(certainExcess(cubicDerivative(curve, 1), 2, 1, 5.001), 0);
  });

  test("no way through another pose between them stays below it", (): void => {
    for (let seed: number = 1; seed <= 200; ++seed) {
      const draw = drawing(seed);
      const some = (size: number): number => size * (2 * draw() - 1);
      const h: number = 0.05 + 2 * draw();
      const ends = [some(5), some(10), some(5), some(10)] as const;
      const middle: number = h * (0.1 + 0.8 * draw());
      const [q, v]: readonly [number, number] = [some(5), some(10)];
      const whole: Float64Array = join(...ends, h);
      const halves = [join(ends[0], ends[1], q, v, middle), join(q, v, ends[2], ends[3], h - middle)] as const;
      for (const order of [1, 2] as const) {
        const certain: number = certainExcess(cubicDerivative(whole, order), h, order, 0);
        assert.ok(greatest(whole, h, order) >= certain * (1 - 1e-9));
        assert.ok(Math.max(greatest(halves[0], middle, order), greatest(halves[1], h - middle, order)) >= certain * (1 - 1e-9));
      }
    }
  });
});
