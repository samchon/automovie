import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieBernsteinGrid64, AutoMovieVector3Tuple } from "@automovie/interface";

import { countLeastUnits } from "../test/engine/countLeastUnits";
import { makeRng } from "../test/engine/makeRng";
import { boundBicubicSecondDerivatives64 } from "./boundBicubicSecondDerivatives64";

describe("boundBicubicSecondDerivatives64", () => {
  test("computes exact Taylor error bounds while reading each of the 16 control points once (NM12)", () => {
    // Quadratic surface z = x^2 + x*y + 2*y^2 on [0,1]^2:
    // Bernstein control points for x=u, y=v, z = u^2 + u*v + 2*v^2:
    // u^2 -> [0, 0, 1/3, 1], u*v -> (i/3)*(j/3), 2*v^2 -> [0, 0, 2/3, 2].
    const u2: readonly number[] = [0, 0, 1 / 3, 1];
    let pointReads: number = 0;
    const rawGrid: AutoMovieBernsteinGrid64 = Array.from(
      { length: 4 },
      (_: unknown, r: number) =>
        Array.from({ length: 4 }, (__: unknown, c: number): AutoMovieVector3Tuple => [
          c / 3,
          r / 3,
          u2[c]! + (c * r) / 9 + 2 * u2[r]!,
        ]),
    );
    const trackedGrid: AutoMovieBernsteinGrid64 = rawGrid.map(
      (row) =>
        new Proxy(row, {
          get(target, prop, receiver) {
            if (typeof prop === "string" && /^\d+$/.test(prop)) pointReads += 1;
            return Reflect.get(target, prop, receiver);
          },
        }),
    );
    const [euu, euv, evv] = boundBicubicSecondDerivatives64(trackedGrid);
    // Exact second derivatives: d2z/du2 = 2 -> 2/8 = 0.25, d2z/dudv = 1 -> 1/4 = 0.25, d2z/dv2 = 4 -> 4/8 = 0.5.
    assert.ok(Math.abs(euu - 0.25) <= 1e-12, `euu=${euu}`);
    assert.ok(Math.abs(euv - 0.25) <= 1e-12, `euv=${euv}`);
    assert.ok(Math.abs(evv - 0.5) <= 1e-12, `evv=${evv}`);
    assert.ok(
      pointReads <= 16,
      `expected <= 16 grid control-point reads, got ${pointReads}`,
    );
  });

  test("bounds the exact terms from above, within their rounding, at every size and offset", () => {
    const random = makeRng(5);
    const least = (values: readonly bigint[]): bigint => values.reduce((sum, value) => sum + value * value, 0n);
    for (const size of [2 ** -1072, 2 ** -600, 1, 2 ** 600, 2 ** 1000])
      for (const offset of [0, 2 ** 20])
        for (let round: number = 0; round < 8; ++round) {
          const coordinate = (): number => size * (random() - 0.5 + offset);
          const grid: AutoMovieBernsteinGrid64 = Array.from({ length: 4 }, () =>
            Array.from({ length: 4 }, (): AutoMovieVector3Tuple => [coordinate(), coordinate(), coordinate()]));
          const whole: bigint[][][] = grid.map((row) => row.map((point) => point.map(countLeastUnits)));
          const at = (row: number, column: number, axis: number): bigint => whole[row]![column]![axis]!;
          // Squared lengths of the second differences, largest first.
          const largest = (rows: number, columns: number, read: (row: number, column: number, axis: number) => bigint): bigint => {
            let most: bigint = 0n;
            for (let row: number = 0; row < rows; ++row)
              for (let column: number = 0; column < columns; ++column) {
                const square: bigint = least([0, 1, 2].map((axis) => read(row, column, axis)));
                if (square > most) most = square;
              }
            return most;
          };
          const squares: bigint[] = [
            largest(4, 2, (r, c, k) => at(r, c, k) - 2n * at(r, c + 1, k) + at(r, c + 2, k)),
            largest(3, 3, (r, c, k) => at(r + 1, c + 1, k) - at(r + 1, c, k) - at(r, c + 1, k) + at(r, c, k)),
            largest(2, 4, (r, c, k) => at(r, c, k) - 2n * at(r + 1, c, k) + at(r + 2, c, k)),
          ];
          const reach: bigint = countLeastUnits(Math.max(...grid.flat(2).map(Math.abs)));
          // 2048 epsilons of the largest coordinate, and a few least magnitudes.
          const slack: bigint = (reach >> 41n) + 64n;
          // The terms are 6 / 8, 9 / 4 and 6 / 8 of the lengths.
          for (const [k, [up, down]] of ([[6n, 8n], [9n, 4n], [6n, 8n]] as const).entries()) {
            const exact: bigint = up * up * squares[k]!;
            const bound: bigint = down * countLeastUnits(boundBicubicSecondDerivatives64(grid)[k]!);
            assert.ok(bound * bound >= exact, `term ${k} of size ${size} at ${offset} is too small`);
            assert.ok(bound <= slack || (bound - slack) * (bound - slack) <= exact, `term ${k} of size ${size} at ${offset} is too large`);
          }
        }
  });

  test("throws when second differences overflow binary64", () => {
    const huge: AutoMovieVector3Tuple = [1e308, 0, 0];
    const negHuge: AutoMovieVector3Tuple = [-1e308, 0, 0];
    const row = [huge, negHuge, huge, negHuge];
    assert.throws(
      () => boundBicubicSecondDerivatives64([row, row, row, row]),
      /overflowed tensor derivative estimate/,
    );
  });
});

test("nested bicubic bounds preserve each enclosing planar grid", () => {
  const plane = (offset: number): AutoMovieBernsteinGrid64 => Array.from(
    { length: 4 }, (_, y) => Array.from({ length: 4 }, (_, x): AutoMovieVector3Tuple => [x, y, offset]),
  );
  const other = plane(100);
  let reads = 0;
  const grid = new Proxy(plane(0), {
    get(target, key, receiver) {
      if (key === "2") {
        ++reads;
        boundBicubicSecondDerivatives64(other);
      }
      return Reflect.get(target, key, receiver);
    },
  });
  for (const n of [8, 16]) {
    reads = 0;
    for (let i = 0; i < n; ++i) assert.deepEqual(boundBicubicSecondDerivatives64(grid), [0, 0, 0]);
    assert.equal(reads, n);
  }
});
