import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieBernsteinGrid64, AutoMovieVector3Tuple } from "@automovie/interface";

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
