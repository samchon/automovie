import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalBalanceCopRows } from "./preparePhysicalBalanceCopRows";

describe("preparePhysicalBalanceCopRows", () => {
  const support = [
    { x: -0.1, y: -0.1 },
    { x: 0.1, y: 0.1 },
    { x: -0.1, y: 0.1 },
    { x: 0.1, y: -0.1 },
  ];
  const feedForward = { x: 0.03, y: -0.01 };
  const rows = preparePhysicalBalanceCopRows(0.02)(support, feedForward);
  const excess = (cop: { x: number; y: number }): number =>
    Math.max(
      ...rows.map(
        (row): number =>
          row.a[0] * (cop.x - feedForward.x) + row.a[1] * (cop.y - feedForward.y) - row.b,
      ),
    );

  test("acts on the centre-of-pressure feedback alone", () => {
    for (const row of rows) assert.deepEqual(row.a.slice(2), [0, 0]);
  });

  test("admits feedback that keeps the pressure inside the shrunk hull and refuses it beyond", () => {
    assert.ok(excess({ x: 0, y: 0 }) < 0);
    assert.ok(Math.abs(excess({ x: 0.08, y: 0 })) < 1e-12);
    assert.ok(excess({ x: 0.09, y: 0 }) > 0);
    assert.ok(excess({ x: 0, y: -0.09 }) > 0);
  });

  test("adds no rows for an empty support", () => {
    assert.deepEqual(preparePhysicalBalanceCopRows(0.02)([], feedForward), []);
  });
});
