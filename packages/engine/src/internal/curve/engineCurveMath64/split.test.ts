import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { cubic } from "./cubic";
import { split } from "./split";

describe("split", () => {
  const line: [number, number, number][] = [
    [0, 0, 0],
    [1, 0, 0],
    [2, 0, 0],
    [3, 0, 0],
  ];

  test("halves evenly spaced controls by de Casteljau in either blend order", () => {
    for (const affine of [false, true]) {
      const [left, right] = split(line, 0.5, affine);
      assert.deepEqual(left.map((p) => p[0]), [0, 0.5, 1, 1.5]);
      assert.deepEqual(right.map((p) => p[0]), [1.5, 2, 2.5, 3]);
    }
  });

  test("shares the split point and reproduces the parent curve on each child", () => {
    const span: [number, number, number][] = [
      [0, 0, 0],
      [0, 4, 0],
      [4, 4, 2],
      [4, 0, 2],
    ];
    const t: number = 0.25;
    const [left, right] = split(span, t);
    assert.deepEqual(left[3], right[0]);
    assert.notEqual(left[3], right[0]);
    for (const u of [0.2, 0.6]) {
      const parentLeft = cubic(span, t * u);
      const parentRight = cubic(span, t + (1 - t) * u);
      cubic(left, u).forEach((v, k) =>
        assert.ok(Math.abs(v - parentLeft[k]!) < 1e-12),
      );
      cubic(right, u).forEach((v, k) =>
        assert.ok(Math.abs(v - parentRight[k]!) < 1e-12),
      );
    }
  });
});
