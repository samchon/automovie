import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalBalanceRateRows } from "./preparePhysicalBalanceRateRows";

describe("preparePhysicalBalanceRateRows", () => {
  const rows = preparePhysicalBalanceRateRows(0.01);

  test("holds the total feedback within dt times the rate of the previous total", () => {
    const out = rows(5, { x: 0.2, y: -0.1 });
    const expected = [
      { a: [1, 0, 1, 0], b: 0.25 },
      { a: [0, 1, 0, 1], b: -0.05 },
      { a: [-1, 0, -1, 0], b: -0.15 },
      { a: [0, -1, 0, -1], b: 0.15 },
    ];
    out.forEach((row, index: number): void => {
      assert.deepEqual(row.a, expected[index]!.a);
      assert.ok(Math.abs(row.b - expected[index]!.b) < 1e-12);
    });
    assert.equal(out.length, 4);
  });

  test("adds no rows for an unbounded rate", () => {
    assert.deepEqual(rows(Infinity, { x: 0, y: 0 }), []);
  });
});
