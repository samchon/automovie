import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanMonotoneCubicPrepareInterpolate } from "./humanMonotoneCubicPrepareInterpolate";

/** `n` knots of `sqrt` in reverse order, each coordinate behind a counting getter. */
function knots(n: number): {
  pairs: (readonly [number, number])[];
  plain: [number, number][];
  reads: () => number;
} {
  let reads: number = 0;
  const plain: [number, number][] = Array.from(
    { length: n },
    (_: unknown, i: number): [number, number] => [n - 1 - i, Math.sqrt(n - 1 - i)],
  );
  const pairs: (readonly [number, number])[] = plain.map(
    (coords: [number, number]): readonly [number, number] => {
      const pair: [number, number] = [0, 0];
      for (let c: number = 0; c < 2; ++c)
        Object.defineProperty(pair, c, {
          get: (): number => {
            ++reads;
            return coords[c]!;
          },
        });
      return pair;
    },
  );
  return { pairs, plain, reads: (): number => reads };
}

describe("humanMonotoneCubicPrepareInterpolate", (): void => {
  test("copies each knot once and samples without reading the knots", (): void => {
    for (const n of [8, 64]) {
      const { pairs, plain, reads } = knots(n);
      const read: (x: number) => number = humanMonotoneCubicPrepareInterpolate(pairs);
      assert.equal(reads(), 2 * n, `${n} knots`);

      // The end values hold below and beyond the knots.
      assert.ok(nclose(read(-3), 0, 1e-15));
      assert.ok(nclose(read(n + 5), Math.sqrt(n - 1), 1e-15));

      // Inside, the curve meets its knots and stays between neighbours, in
      // forward, reversed and repeated order.
      const xs: number[] = [0.5, n - 1.5, n / 2 + 0.25, 1, n - 2, 0.5];
      const expected: number[] = xs.map(read);
      for (const [k, x] of [...xs.entries(), ...[...xs.entries()].reverse()]) {
        const y: number = read(x);
        assert.ok(nclose(y, expected[k]!, 1e-15));
        assert.ok(y >= Math.sqrt(Math.floor(x)) - 1e-12 && y <= Math.sqrt(Math.ceil(x)) + 1e-12);
        if (Number.isInteger(x)) assert.ok(nclose(y, Math.sqrt(x), 1e-12));
      }
      assert.equal(reads(), 2 * n);

      // Knots moved after preparation leave the prepared curve alone; a
      // curve prepared on the moved knot passes through it.
      plain[n - 2]![1] = 0.9;
      assert.ok(nclose(read(1), 1, 1e-12));
      assert.equal(reads(), 2 * n);
      assert.ok(nclose(humanMonotoneCubicPrepareInterpolate(pairs)(1), 0.9, 1e-12));
    }
  });
});
