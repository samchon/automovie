import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { nearestCycle } from "./nearestCycle";

describe("nearestCycle", (): void => {
  test("shifts by whole periods to the alias nearest the reference", (): void => {
    assert.equal(nearestCycle(350, 0, 360), -10);
    assert.equal(nearestCycle(-350, 0, 360), 10);
    assert.equal(nearestCycle(10, 725, 360), 730);
    assert.equal(nearestCycle(0.25, 3, 1), 3.25);
  });

  test("keeps a value already nearest bit for bit", (): void => {
    assert.equal(nearestCycle(0.1, 0.3, 1), 0.1);
    assert.equal(nearestCycle(-179.9, 0, 360), -179.9);
  });

  test("puts a value half a period away on the upper side", (): void => {
    assert.equal(nearestCycle(180, 0, 360), 180);
    assert.equal(nearestCycle(-180, 0, 360), 180);
    assert.equal(nearestCycle(540, 0, 360), 180);
    assert.equal(nearestCycle(-90, 90, 360), 270);
  });

  test("wraps radians about zero into (-pi, pi]", (): void => {
    const turn: number = 2 * Math.PI;
    assert.equal(nearestCycle(-0.5, 0, turn), -0.5);
    assert.equal(nearestCycle(Math.PI, 0, turn), Math.PI);
    assert.equal(nearestCycle(-Math.PI, 0, turn), Math.PI);
    assert.ok(Math.abs(nearestCycle(7, 0, turn) - (7 - turn)) < 1e-12);
    assert.ok(Math.abs(nearestCycle(-7, 0, turn) - (turn - 7)) < 1e-12);
  });
});
