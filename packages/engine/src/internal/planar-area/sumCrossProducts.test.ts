import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sumCrossProducts } from "./sumCrossProducts";

describe("sumCrossProducts", () => {
  test("sums a counter-clockwise unit square to twice its area", () => {
    const square: [number, number][] = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    assert.equal(sumCrossProducts(square, 0, 1, 0, 0), 2);
  });

  test("gives the same sum in a translated frame", () => {
    const square: { u: number; v: number }[] = [
      { u: 10, v: 20 },
      { u: 12, v: 20 },
      { u: 12, v: 23 },
      { u: 10, v: 23 },
    ];
    assert.equal(sumCrossProducts(square, "u", "v", 10, 20), 12);
  });

  test("returns Infinity once the translated first corner overflows", () => {
    const ring: [number, number][] = [
      [-1.7e308, 0],
      [0, 0],
      [0, 1],
    ];
    assert.equal(sumCrossProducts(ring, 0, 1, 1.7e308, 0), Infinity);
  });

  test("returns Infinity once a product overflows", () => {
    // 1e200 * 1e200 rounds to Infinity before the partial sum sees it.
    const ring: [number, number][] = [
      [1e200, 0],
      [0, 1e200],
      [-1e200, 0],
    ];
    assert.equal(sumCrossProducts(ring, 0, 1, 0, 0), Infinity);
  });
});
