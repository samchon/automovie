import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { sizeHumanThigh } from "./sizeHumanThigh";

/** Half of a hip breadth. */
const HALF: number = 171;

describe("sizeHumanThigh", (): void => {
  test.each([[90, 25], [50, 60], [20, 60], [30, 0], [30, -40]])("on a way of %d mm the three sides take the %d mm by which the tape is shorter", (way, less): void => {
    const changes = sizeHumanThigh(HALF, less, way, 580);
    assert.ok(Math.abs(Math.PI / 2 * changes.reduce((sum, change) => sum + change, 0) - less) < 1e-9, changes.join());
  });

  test("keeps the line of the hip in front and at the side on a long way and takes the back in", (): void => {
    const [side, front, back] = sizeHumanThigh(HALF, 30, 90, 580);
    assert.ok(Math.abs(side + 0.03 * HALF) < 1e-9 && front < 0 && back > 30, `${side}, ${front}, ${back}`);
  });

  test("bends no side more sharply than 40 mm on a shorter way", (): void => {
    const changes = sizeHumanThigh(HALF, 45, 50, 560);
    assert.ok(Math.abs(Math.max(...changes) - 50 * 50 / 160) < 1e-9, changes.join());
    assert.ok(changes.every((change) => Math.abs(change) <= 50 * 50 / 160 + 1e-9), changes.join());
  });

  test("takes all three in alike where the way is too short for the tape", (): void => {
    const changes = sizeHumanThigh(HALF, 60, 20, 520);
    assert.ok(changes.every((change) => Math.abs(change - changes[0]) < 1e-9) && changes[0] > 20 * 20 / 160, changes.join());
  });
});
