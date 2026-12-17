import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { locateSpan } from "./locateSpan";

describe("locateSpan", () => {
  test("opens each interior knot's span to its right and clamps to the end spans", () => {
    const knots: number[] = [0, 1, 2, 3];
    const table: Array<[number, number]> = [
      [-1, 0],
      [0, 0],
      [0.5, 0],
      // An interior knot starts the span on its right.
      [1, 1],
      [1.5, 1],
      [2, 2],
      // The last knot and beyond read the last span.
      [3, 2],
      [4, 2],
    ];
    for (const [x, span] of table)
      assert.equal(locateSpan(knots, x), span, `x = ${x}`);
  });

  test("reads the one span of two knots everywhere", () => {
    for (const x of [-1, 0, 0.5, 1, 2])
      assert.equal(locateSpan([0, 1], x), 0, `x = ${x}`);
  });

  test("gives the last knot of a closed table the closing span", () => {
    const knots: number[] = [0, 1, 3];
    assert.equal(locateSpan(knots, 2.9, 3), 1);
    assert.equal(locateSpan(knots, 3, 3), 2);
    assert.equal(locateSpan(knots, 9, 3), 2);
  });
});
