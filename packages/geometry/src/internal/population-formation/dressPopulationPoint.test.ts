import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { dressPopulationPoint } from "./dressPopulationPoint";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

describe("dressPopulationPoint", () => {
  test("returns the exact place without dressing or with a zero tolerance", () => {
    const point: IAutoMovieVector3 = { x: 1.25, y: 0.5, z: -2 };
    assert.equal(dressPopulationPoint(3, 5, undefined, point), point);
    assert.deepEqual(dressPopulationPoint(3, 5, { x: 0, z: 0 }, point), point);
  });

  test("moves by the share of the tolerance that the caller has drawn", () => {
    assert.deepEqual(
      dressPopulationPoint(
        3,
        5,
        { x: 0.25, z: 0.125 },
        { x: 1, y: 7, z: 2 },
        { x: -1, z: 0.5 },
      ),
      { x: 0.75, y: 7, z: 2.0625 },
    );
  });

  test("draws both deviations evenly over their tolerance and apart from each other", () => {
    const dressing = { x: 0.3, z: 0.5 };
    const count: number = 10_000;
    const drawn: IAutoMovieVector3[] = Array.from({ length: count }, (_, slot) =>
      dressPopulationPoint(3, slot, dressing, ORIGIN),
    );
    const mean = (read: (point: IAutoMovieVector3) => number): number =>
      drawn.reduce((sum, point) => sum + read(point), 0) / count;
    // The standard error of a mean is the deviation of one draw over the root of the count.
    const within = (value: number, expected: number, variance: number): void =>
      assert.ok(
        Math.abs(value - expected) <= 4 * Math.sqrt(variance / count),
        `${value} of ${expected}`,
      );
    for (const axis of ["x", "z"] as const) {
      const bound: number = dressing[axis];
      assert.ok(drawn.every((point) => Math.abs(point[axis]) <= bound));
      // Evenly over [-b, b]: the mean is 0, that of the square b²/3 and that of its square b⁴/5.
      within(mean((point) => point[axis]), 0, bound ** 2 / 3);
      within(
        mean((point) => point[axis] ** 2),
        bound ** 2 / 3,
        (4 * bound ** 4) / 45,
      );
    }
    within(
      mean((point) => point.x * point.z),
      0,
      (dressing.x ** 2 * dressing.z ** 2) / 9,
    );
  });

  test("draws the same from one seed and slot, and another from another", () => {
    const draw = (seed: number, slot: number): IAutoMovieVector3 =>
      dressPopulationPoint(seed, slot, { x: 0.3, z: 0.5 }, ORIGIN);
    assert.deepEqual(draw(3, 5), draw(3, 5));
    assert.notDeepEqual(draw(3, 5), draw(4, 5));
    assert.notDeepEqual(draw(3, 5), draw(3, 6));
  });
});
