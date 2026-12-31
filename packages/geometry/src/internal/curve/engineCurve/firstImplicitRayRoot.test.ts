import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IImplicitRayRead } from "./IImplicitRayRead";
import { firstImplicitRayRoot } from "./firstImplicitRayRoot";

const noise: number = 1e-15;

describe("firstImplicitRayRoot", () => {
  test("finds both sides of a wall a micrometre thick on a ray of a metre", () => {
    // (t - 700)(t - 700.001) is negative inside the wall only; its second derivative is 2.
    const wall = (t: number): IImplicitRayRead => ({ value: (t - 700) * (t - 700.001), slope: 2 * t - 1400.001, bend: 2, noise });
    const root = firstImplicitRayRoot(wall, 1000, 2, 1e-12)!;
    assert.equal(root.touching, false);
    assert.ok(Math.abs(root.at - 700) <= 1e-9);
  });

  test("returns the first of many crossings", () => {
    // sin(t) - 0.5 first vanishes at pi / 6.
    const wave = (t: number): IImplicitRayRead => ({ value: Math.sin(t) - 0.5, slope: Math.cos(t), bend: -Math.sin(t), noise });
    assert.ok(Math.abs(firstImplicitRayRoot(wave, 1000, 1, 1e-13)!.at - Math.PI / 6) <= 1e-12);
  });

  test("names a tangent, keeps a start on the level and proves a miss", () => {
    const bowl = (level: number) => (t: number): IImplicitRayRead => ({ value: (t - 3) * (t - 3) - level, slope: 2 * (t - 3), bend: 2, noise });
    const tangent = firstImplicitRayRoot(bowl(0), 10, 2, 1e-9)!;
    assert.equal(tangent.touching, true);
    assert.ok(Math.abs(tangent.at - 3) <= 1e-6);
    assert.equal(firstImplicitRayRoot(bowl(9), 10, 2, 1e-12)!.at, 0);
    assert.equal(firstImplicitRayRoot(bowl(-1e-6), 10, 2, 1e-12), null);
  });

  test("misses no crossing when the slopes it reads are wrong", () => {
    for (const slope of [1e6, -1e6, 0]) {
      const wall = (t: number): IImplicitRayRead => ({ value: (t - 700) * (t - 700.001), slope, bend: 2, noise });
      const root = firstImplicitRayRoot(wall, 1000, 2, 1e-12)!;
      assert.equal(root.touching, false, `slope ${slope}`);
      assert.ok(Math.abs(root.at - 700) <= 1e-9, `slope ${slope}: ${root.at}`);
    }
  });

  test("takes either end of the search as a crossing when its value is within the rounding", () => {
    const start = (t: number): IImplicitRayRead => ({ value: t + 4e-16, slope: 1, bend: 0, noise });
    assert.deepEqual(firstImplicitRayRoot(start, 10, 0, 1e-12), { at: 0, touching: false });
    const end = (t: number): IImplicitRayRead => ({ value: 10 - t + 4e-16, slope: -1, bend: 0, noise });
    assert.deepEqual(firstImplicitRayRoot(end, 10, 0, 1e-12), { at: 10, touching: false });
  });

  test("excludes a whole range from its two ends and halves only under a looser bound", () => {
    const count = (bound: number): number => {
      let reads: number = 0;
      const miss = (t: number): IImplicitRayRead => {
        reads += 1;
        return { value: (t - 5) * (t - 5) + 1, slope: 2 * (t - 5), bend: 2, noise };
      };
      assert.equal(firstImplicitRayRoot(miss, 10, bound, 1e-12), null);
      return reads;
    };
    assert.equal(count(2), 2);
    assert.ok(count(4) > 2);
  });
});
