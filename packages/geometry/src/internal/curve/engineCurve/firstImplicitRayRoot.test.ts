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
});
