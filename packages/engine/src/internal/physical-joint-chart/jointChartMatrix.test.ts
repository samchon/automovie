import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { jointChartMatrix } from "./jointChartMatrix";

describe("jointChartMatrix", () => {
  test("is the identity for no rotation", () => {
    assert.deepEqual(jointChartMatrix({ x: 0, y: 0, z: 0, w: 1 }), [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]);
  });

  test("turns x onto y for a quarter turn about z", () => {
    const m = jointChartMatrix({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 });
    const expected = [
      [0, -1, 0],
      [1, 0, 0],
      [0, 0, 1],
    ];
    m.forEach((row, i: number): void =>
      row.forEach((value: number, j: number): void =>
        assert.ok(Math.abs(value - expected[i]![j]!) < 1e-12, `${i}${j}`),
      ),
    );
  });
});
