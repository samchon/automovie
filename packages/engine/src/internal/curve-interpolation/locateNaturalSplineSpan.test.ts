import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { locateNaturalSplineSpan } from "./locateNaturalSplineSpan";

describe("locateNaturalSplineSpan", () => {
  test("opens each interior knot's span to its right and clamps to the end spans", () => {
    const xs: number[] = [0, 1, 2, 3];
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
      assert.equal(locateNaturalSplineSpan(xs, x), span, `x = ${x}`);
  });

  test("reads the one span of two knots everywhere", () => {
    for (const x of [-1, 0, 0.5, 1, 2])
      assert.equal(locateNaturalSplineSpan([0, 1], x), 0, `x = ${x}`);
  });
});
