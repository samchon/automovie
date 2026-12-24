import type { IAutoMovieDirections } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readTurnHold } from "./readTurnHold";

const RADIAN: number = Math.PI / 180;

/** The missing angle in degrees for a turn about one axis, or about two of them in equal parts. */
function missOf(hold: IAutoMovieDirections, degrees: number, axes: readonly number[], sign: number = 1): number {
  const read = readTurnHold(hold);
  assert.ok(read);
  const turn: Float64Array = Float64Array.of(0, 0, 0, sign * Math.cos((degrees * RADIAN) / 2));
  for (const axis of axes) turn[axis] = (sign * Math.sin((degrees * RADIAN) / 2)) / Math.sqrt(axes.length);
  return (2 * Math.asin(Math.min(Math.hypot(...read(turn)), 1))) / RADIAN;
}
function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 0.05, `${actual} is not ${expected}`);
}

describe("How far a turn is from the turns that a loop admits", (): void => {
  test("a hold of all three directions misses the whole angle", (): void => {
    for (const degrees of [0, 40, -40, 170]) for (const sign of [1, -1]) near(missOf({}, degrees, [0, 2], sign), Math.abs(degrees));
    near(missOf({ turnZ: { type: "held", value: 30 } }, 45, [2]), 15);
  });

  test("a hinge lets its own axis go", (): void => {
    const hinge: IAutoMovieDirections = { turnZ: { type: "open" } };
    near(missOf(hinge, 130, [2]), 0);
    near(missOf(hinge, 25, [0]), 25);
  });

  test("a range is missed by the way to its nearer end", (): void => {
    const range: IAutoMovieDirections = { turnZ: { type: "bounded", least: 10, most: 30 } };
    for (const sign of [1, -1]) {
      near(missOf(range, 20, [2], sign), 0);
      near(missOf(range, 50, [2], sign), 20);
      near(missOf(range, -40, [2], sign), 50);
      // From 200 degrees the way to both ends is 170 degrees.
      near(missOf(range, 195, [2], sign), 165);
      near(missOf(range, 205, [2], sign), 165);
    }
  });

  test("ranges in two directions have no such number", (): void => {
    const range = { type: "bounded", least: -5, most: 5 } as const;
    assert.equal(readTurnHold({ turnX: range, turnZ: range }), null);
  });
});
