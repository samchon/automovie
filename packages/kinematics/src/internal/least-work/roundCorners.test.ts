import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readKnot } from "./readKnot";
import { roundCorners } from "./roundCorners";

const [CORNER, VALUE, TOLERANCE]: readonly [number, number, number] = [1, 5, 0.1];

/** The rate and the second rate on each side of the corner. */
interface ISides {
  readonly rates: readonly [before: number, after: number];
  readonly bends: readonly [before: number, after: number];
}

/** Two parabolas that meet at the corner, each over one second. */
const meet = ({ rates: [before, after], bends: [first, last] }: ISides): IAutoMovieStagedCurve => ({
  kind: "scalar", width: 1, times: Float64Array.of(0, CORNER, 2),
  // The first one is written from its own begin.
  coefficients: Float64Array.of(VALUE - before + first / 2, before - first, first / 2, 0, VALUE, after, last / 2, 0),
});
const heightAt = ({ rates, bends }: ISides, second: number): number => {
  const [side, away]: readonly [0 | 1, number] = [second < CORNER ? 0 : 1, second - CORNER];
  return VALUE + away * (rates[side] + (away * bends[side]) / 2);
};

describe("Rounding the corner between two pieces that bend", (): void => {
  test.each<readonly [string, ISides]>([
    ["bend apart", { rates: [0.2, -0.1], bends: [40, -50] }],
    ["bend alike", { rates: [0.2, -0.1], bends: [-40, -50] }],
    ["hardly bend", { rates: [5, -4], bends: [4, 6] }],
  ])("sides that %s are left by half the tolerance at most, and only as near to the corner as that takes", (_, sides) => {
    const rounded: IAutoMovieStagedCurve = roundCorners(meet(sides), TOLERANCE);
    const jump: number = Math.abs(sides.rates[1] - sides.rates[0]);
    const bend: number = Math.max(...sides.bends.map(Math.abs));
    // The seconds at which the jump and the bend together take half the tolerance.
    const reach: number = (Math.sqrt(jump * jump + 8 * bend * TOLERANCE) - jump) / (2 * bend);
    assert.equal(rounded.times.length, 4);
    for (const [index, second] of [0, CORNER - reach, CORNER + reach, 2].entries())
      assert.ok(Math.abs(rounded.times[index]! - second) < 1e-9, `knot ${index} at ${rounded.times[index]} for ${second} s`);
    for (let step: number = 0; step <= 2000; ++step) {
      const second: number = step / 1000;
      const miss: number = Math.abs(readKnot(rounded, second, "right").value[0]! - heightAt(sides, second));
      const most: number = Math.abs(second - CORNER) < reach ? TOLERANCE / 2 : 0;
      assert.ok(miss <= most + 1e-11, `${miss} at ${second} s`);
    }
    for (const second of rounded.times.subarray(1, -1)) {
      const [left, right] = [readKnot(rounded, second, "left"), readKnot(rounded, second, "right")];
      assert.ok(Math.abs(left.value[0]! - right.value[0]!) < 1e-9 && Math.abs(left.rate[0]! - right.rate[0]!) < 1e-9, `a jump at ${second} s`);
    }
  });

  test("pieces that pass on their rate keep their form, however they bend", (): void => {
    const sides: ISides = { rates: [0.2, 0.2], bends: [40, -50] };
    const rounded: IAutoMovieStagedCurve = roundCorners(meet(sides), TOLERANCE);
    for (let step: number = 0; step <= 200; ++step)
      assert.ok(Math.abs(readKnot(rounded, step / 100, "right").value[0]! - heightAt(sides, step / 100)) < 1e-11);
  });
});
