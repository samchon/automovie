import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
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
});
