import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lagBehind } from "./lagBehind";
import { shareTurn } from "./shareTurn";
import { slopeRows } from "./slopeRows";

describe("What trails behind its lead", (): void => {
  const near = (value: number, wanted: number, error: number): void =>
    assert.ok(
      Math.abs(value - wanted) <= error,
      `${value} in place of ${wanted}`,
    );

  test("behind a straight way it follows the tractrix, however the way is divided", (): void => {
    const wanted: number = 2 * AutoMovieGeometryMath.atan2(AutoMovieGeometryMath.tan(1) * AutoMovieGeometryMath.exp(-3), 1);
    let off: number = 2;
    for (let step: number = 0; step < 7; ++step) off = lagBehind(off, 0, 3 / 7);
    near(off, wanted, 1e-9);
    near(lagBehind(2, 0, 3), wanted, 1e-9);
  });

  test("on a circle it keeps the angle whose sine is the trail over the radius", (): void => {
    const [trail, radius, step]: readonly [number, number, number] = [
      0.4, 2, 0.02,
    ];
    let off: number = 0;
    for (let way: number = 0; way < 6; way += step)
      off = lagBehind(off, step / radius, step / trail);
    near(off, -AutoMovieGeometryMath.asin(trail / radius), 0.002);
  });

  test("without a trail it lies along the way, and without a way it stays", (): void => {
    assert.equal(lagBehind(1.2, 0.3, Infinity), 0);
    near(lagBehind(1.2, 0, 0), 1.2, 1e-12);
  });
});

describe("One turn for the touches that it serves", (): void => {
  test("one touch asks for its way over the radius", (): void => {
    assert.equal(shareTurn([0.25], [2], 0.25), -8);
  });

  test("of several each counts by its lever, and what moves nothing stays", (): void => {
    // Levers 2 and 1 with the speeds 3 and 4 ask for -1.5 and -4, by the weights 4 and 1.
    assert.equal(shareTurn([2, 1], [3, 4], 2), -2);
    assert.equal(shareTurn([1e-12], [1], 1), 0);
    assert.equal(shareTurn([], [], 1), 0);
  });
});

describe("Rates of rows of numbers", (): void => {
  test("a parabola has its own rates at uneven seconds, and two rows a straight line", (): void => {
    const seconds: readonly number[] = [0, 0.5, 2, 2.25];
    const rates = slopeRows(
      seconds,
      seconds.map((at) => [3 * at * at - at, 5]),
    );
    rates.forEach(([first, second], index) => {
      assert.ok(Math.abs(first! - (6 * seconds[index]! - 1)) < 1e-9);
      assert.ok(Math.abs(second!) < 1e-9);
    });
    assert.deepEqual(slopeRows([1, 3], [[2], [8]]), [[3], [3]]);
  });
});
