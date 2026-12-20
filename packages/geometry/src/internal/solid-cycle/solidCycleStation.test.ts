import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { solidCycleStation } from "./solidCycleStation";

describe("solidCycleStation", () => {
  const cycle = { chart: [[1, 0], [2, 2], [3, 4]] as [number, number][] };
  test("interpolates the winding line at a phase, the closing chord included", () => {
    assert.equal(solidCycleStation(cycle, 1, 6), 1.5);
    assert.equal(solidCycleStation(cycle, 3, 6), 2.5);
    assert.equal(solidCycleStation(cycle, 5, 6), 2);
  });

  test("reads a phase outside one turn at its image", () => {
    assert.equal(solidCycleStation(cycle, 7, 6), 1.5);
    assert.equal(solidCycleStation(cycle, -1, 6), 2);
  });

  test("follows a falling winding line", () => {
    const falling = { chart: [[1, 0], [2, -2], [3, -4]] as [number, number][] };
    assert.equal(solidCycleStation(falling, -1, 6), 1.5);
    assert.equal(solidCycleStation(falling, 1, 6), 2);
  });
});
