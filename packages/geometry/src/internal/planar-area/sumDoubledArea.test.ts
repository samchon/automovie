import assert from "node:assert/strict";
import { describe, test } from "vitest";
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

  test("keeps a far-translated unit square exact and a collinear ring at zero", () => {
    const low: number = 1e12;
    const square = [
      { x: low, y: low },
      { x: low + 1, y: low },
      { x: low + 1, y: low + 1 },
      { x: low, y: low + 1 },
    ];
    assert.equal(sumDoubledArea(square, "x", "y"), 2);
    assert.equal(sumDoubledArea([...square].reverse(), "x", "y"), -2);
    const line = [
      { x: low, y: low },
      { x: low + 1, y: low + 1 },
      { x: low + 2, y: low + 2 },
    ];
    assert.equal(sumDoubledArea(line, "x", "y"), 0);
  });

  test("measures a ring spanning the whole binary64 range without overflow", () => {
    // Width 2e308 and height 2e-308: area 4, doubled 8.
    const thin = [
      { x: -1e308, y: -1e-308 },
      { x: 1e308, y: -1e-308 },
      { x: 1e308, y: 1e-308 },
      { x: -1e308, y: 1e-308 },
    ];
    assert.ok(Math.abs(sumDoubledArea(thin, "x", "y") - 8) <= 1e-12);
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
