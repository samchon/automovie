import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePchipField } from "./preparePchipField";

describe("preparePchipField", () => {
  // Components (s, 2 s) at stations s = 0, 1, 2.
  const x: number[] = [0, 1, 2];
  const y: number[][] = [
    [0, 0],
    [1, 2],
    [2, 4],
  ];

  test("resolves componentwise slopes and powers", () => {
    const field = preparePchipField(x, y);
    assert.deepEqual(field.derivatives, [
      [1, 2],
      [1, 2],
      [1, 2],
    ]);
    assert.deepEqual(field.coefficients[0], [
      [0, 0, 1, 0],
      [0, 0, 2, 0],
    ]);
  });

  test("replaces selected endpoint rows", () => {
    const field = preparePchipField(x, y, { type: "endpoints", start: [0, 0] });
    assert.deepEqual(field.derivatives, [
      [0, 0],
      [1, 2],
      [1, 2],
    ]);
  });

  test("replaces every station row", () => {
    const rows: number[][] = [
      [3, 3],
      [4, 4],
      [5, 5],
    ];
    assert.deepEqual(preparePchipField(x, y, { type: "stations", rows }).derivatives, rows);
  });

  test("refuses mismatched supports and slope rows", () => {
    assert.throws(() => preparePchipField(x, [[0], [1, 2], [2, 4]]), /^Error: Matching PCHIP supports required$/);
    assert.throws(() => preparePchipField(x, y.slice(1)), /^Error: PCHIP supports required$/);
    assert.throws(
      () => preparePchipField(x, y, { type: "stations", rows: [[0, 0]] }),
      /^Error: PCHIP derivatives need one row per station$/,
    );
    assert.throws(
      () => preparePchipField(x, y, { type: "endpoints", end: [0] }),
      /^Error: PCHIP derivative rows must match the components$/,
    );
  });
});
