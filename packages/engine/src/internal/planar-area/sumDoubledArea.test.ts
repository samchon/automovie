import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sumDoubledArea } from "./sumDoubledArea";

describe("sumDoubledArea", () => {
  test("is positive for a counter-clockwise ring and negative reversed", () => {
    const ring: [number, number][] = [
      [1, 1],
      [4, 1],
      [4, 3],
      [1, 3],
    ];
    assert.equal(sumDoubledArea(ring, 0, 1), 12);
    assert.equal(sumDoubledArea([...ring].reverse(), 0, 1), -12);
  });

  test("is 0 below three corners", () => {
    assert.equal(sumDoubledArea([], 0, 1), 0);
    assert.equal(sumDoubledArea([{ x: 1, y: 2 }, { x: 3, y: 5 }], "x", "y"), 0);
  });

  test("falls back to the untranslated frame when translation overflows", () => {
    // Translating by the first corner turns -1e308 into -2e308, an overflow,
    // while the untranslated triangle of base 2e308 and height 1e-300 has
    // area 1e8, clockwise.
    const ring: [number, number][] = [
      [1e308, 0],
      [-1e308, 0],
      [0, 1e-300],
    ];
    const doubled: number = sumDoubledArea(ring, 0, 1);
    assert.ok(Math.abs(doubled + 2e8) <= 2e8 * 1e-15);
  });
});
