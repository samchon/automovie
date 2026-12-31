import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { derivative } from "./derivative";

describe("derivative", () => {
  const line: [number, number, number][] = [
    [0, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [3, 0, 0],
  ];

  test("divides the Bernstein derivative by the chart width", () => {
    assert.deepEqual(derivative(line, 0.5, 1), [3, 0, 0]);
    assert.deepEqual(derivative(line, 0.5, 3), [1, 0, 0]);
    assert.deepEqual(derivative(line, 0.25, -3), [-1, -0, -0]);
  });

  test("reads 3 (P1 - P0) and 3 (P3 - P2) at the ends", () => {
    const span: [number, number, number][] = [
      [0, 0, 0],
      [0, 2, 0],
      [5, 2, 0],
      [5, 0, 1],
    ];
    assert.deepEqual(derivative(span, 0, 1), [0, 6, 0]);
    assert.deepEqual(derivative(span, 1, 1), [0, -6, 3]);
  });

  test("keeps an inner rate between controls near both binary64 limits", () => {
    // At 1/4 the differences -2, 2 and -2 of the limit weigh 9/16, 6/16 and 1/16. Their sum is
    // -1/2 of the limit, so the rate is -3/2 of it over a width of one and -3/4 over two.
    const big: number = Number.MAX_VALUE;
    const span: [number, number, number][] = [
      [big, 0, 1],
      [-big, 1, 1],
      [big, 2, 1],
      [-big, 3, 1],
    ];
    const [x, y, z] = derivative(span, 0.25, 2);
    assert.ok(Math.abs(x / big + 0.75) <= 8 * Number.EPSILON, `${x}`);
    assert.equal(y, 1.5);
    assert.equal(z, 0);
    assert.equal(derivative(span, 0.25, 1)[0], -Infinity);
  });

  test("keeps an inner rate over a width whose reciprocal overflows", () => {
    const step: number = 2 ** -1000;
    const span: [number, number, number][] = [0, 1, 2, 3].map((k: number) => [k * step, 0, 0]);
    assert.equal(derivative(span, 0.5, 2 ** -1030)[0], 3 * 2 ** 30);
  });
});
