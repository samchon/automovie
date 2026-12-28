import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { broadenHumanThigh } from "./broadenHumanThigh";
import { sizeHumanThigh } from "./sizeHumanThigh";

/** Half of a hip breadth, and the way from the middle to the thigh. */
const HALF: number = 171;
const CLEAR: number = 7;

const size = (less: number, way: number): readonly [number, number, number] =>
  sizeHumanThigh(broadenHumanThigh(HALF, CLEAR, way), less);

describe("sizeHumanThigh", (): void => {
  test.each([[90, 25], [50, 60], [20, 60], [30, 0], [30, -40]])("on a way of %d mm the three sides take the %d mm by which the tape is shorter", (way, less): void => {
    const changes = size(less, way);
    assert.ok(Math.abs(Math.PI / 2 * changes.reduce((sum, change) => sum + change, 0) - less) < 1e-9, changes.join());
  });

  test("makes the thigh as broad as people's on a long way and takes the back in", (): void => {
    const [side, front, back] = size(30, 90);
    // From the thigh's own side at the middle, so the way between the middle and the thigh comes on top. The depth of the hip
    // is taken with the thighs in it, so in front the thigh runs on from there and does not swell out before it.
    assert.ok(Math.abs(HALF - side - CLEAR - 1.03 * HALF) < 1e-9 && front === 0 && back > 30, `${side}, ${front}, ${back}`);
  });

  test("bends no side more sharply than 40 mm on a shorter way", (): void => {
    const changes = size(45, 50);
    assert.ok(Math.abs(Math.max(...changes) - 50 * 50 / 160) < 1e-9, changes.join());
    assert.ok(changes.every((change) => Math.abs(change) <= 50 * 50 / 160 + 1e-9), changes.join());
  });

  test("draws the outer side of a heavy hip in last", (): void => {
    const [side, front, back] = sizeHumanThigh(broadenHumanThigh(263, 12, 50), 63);
    assert.ok(Math.abs(front - 50 * 50 / 160) < 1e-9 && Math.abs(back - front) < 1e-9 && side < 10, `${side}, ${front}, ${back}`);
  });

  test("takes all three in alike where the way is too short for the tape", (): void => {
    const changes = size(60, 20);
    assert.ok(changes.every((change) => Math.abs(change - changes[0]) < 1e-9) && changes[0] > 20 * 20 / 160, changes.join());
  });
});
