import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { tableVariation } from "./tableVariation";

/** One round of 360 that adds 36, with a line of its own slope between two rows. */
const ROUND: readonly (readonly [number, number])[] = [[0, 0], [30, 15], [90, 10], [360, 36]];
const TABLE = { rows: Float64Array.from(ROUND.flat()), repeats: true };
const [RISING, FALLING, FLAT]: readonly [number, number, number] = [0.5, 5 / 60, 26 / 270];

/** What the table gives, read by whole rounds. */
function valueAt(at: number): number {
  const turns: number = Math.floor(at / 360);
  const own: number = at - 360 * turns;
  const row: number = ROUND.findIndex((_, index) =>own <= ROUND[index + 1]![0]);
  const [[from, first], [to, last]] = [ROUND[row]!, ROUND[row + 1]!];
  return 36 * turns + first + ((last - first) * (own - from)) / (to - from);
}

/** Bound the table along `from + speed t + push t^2` over half a second, and compare it with readings. */
function boundAlong(from: number, speed: number, push: number): { readonly found: Float64Array; readonly fastest: number } {
  const SECONDS: number = 0.5;
  const leader = (second: number): number => from + second * (speed + push * second);
  const [begin, end]: readonly [number, number] = [from, leader(SECONDS)];
  // The speed keeps its sign, so the ends are the extremes.
  const [least, greatest]: readonly [number, number] = [Math.min(begin, end), Math.max(begin, end)];
  const fastest: number = Math.max(Math.abs(speed), Math.abs(speed + 2 * push * SECONDS));
  const found: Float64Array = tableVariation(TABLE, {
    begin, least, greatest,
    rates: Float64Array.of(Math.max(Math.abs(least), Math.abs(greatest)), fastest, 2 * Math.abs(push), 0, 0),
  });
  const steps: number = 500;
  for (let step: number = 0; step < steps; ++step) {
    const [one, next] = [step, step + 1].map((index) => valueAt(leader((SECONDS * index) / steps))) as [number, number];
    assert.ok(Math.max(Math.abs(one), Math.abs(next)) <= found[0]! + 1e-9);
    const rate: number = (Math.abs(next - one) * steps) / SECONDS;
    assert.ok(rate <= found[1]! + 1e-9, `${rate} above ${found[1]} at ${leader((SECONDS * step) / steps)}`);
  }
  return { found, fastest };
}

describe("The bound of a table that repeats", (): void => {
  test.each([
    ["inside of a round", 20, 40, 8, RISING],
    ["where a round ends and the next one begins", 350, 40, 8, RISING],
    ["where a round before the first one ends", -12, 40, 8, RISING],
    ["from a later round back", 370, -40, -8, RISING],
    ["with the steepest line outside of the part", 440, 40, 8, FLAT],
  ])("a row that is passed %s leaves the first rate alone", (_, from, speed, push, steepest) => {
    const { found, fastest } = boundAlong(from, speed, push);
    assert.ok(Math.abs(found[1]! - steepest * fastest) < 1e-9, `${found[1]} for ${steepest * fastest}`);
    assert.deepEqual(Array.from(found.subarray(2)), [Infinity, Infinity, Infinity]);
  });

  test.each([[40, FALLING], [400, FALLING], [100, FLAT], [-200, FLAT]])("on one line from %d every rate is that of the leader times its slope", (from, slope) => {
    const { found, fastest } = boundAlong(from, 40, 8);
    for (const [order, rate] of [[1, fastest], [2, 16], [3, 0], [4, 0]] as const)
      assert.ok(Math.abs(found[order]! - slope * rate) < 1e-9, `order ${order}: ${found[order]}`);
  });

  test("a leader that goes a round and more meets every line", (): void => {
    const { found, fastest } = boundAlong(100, 800, 0);
    assert.ok(Math.abs(found[1]! - RISING * fastest) < 1e-9);
    assert.equal(found[2], Infinity);
  });
});
