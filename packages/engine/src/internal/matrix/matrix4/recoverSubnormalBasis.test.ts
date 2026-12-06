import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { recoverSubnormalBasis } from "./recoverSubnormalBasis";

describe("recoverSubnormalBasis", () => {
  const tiny: number = 2 ** -1030;
  const x = { x: 1, y: 0, z: 0 };
  const y = { x: 0, y: 1, z: 0 };
  const z = { x: 0, y: 0, z: 1 };
  const matrix = (column0: readonly [number, number, number]): number[] => [
    ...column0,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    1,
  ];

  test("keeps the columns without exactly one subnormal scale", () => {
    const columns = [x, y, z];
    assert.equal(recoverSubnormalBasis(matrix([1, 0, 0]), [1, 1, 1], columns), columns);
    assert.equal(recoverSubnormalBasis(matrix([tiny, 0, 0]), [tiny, tiny, 1], columns), columns);
  });

  test("fills a dropped weak column from the strong axes", () => {
    assert.deepEqual(recoverSubnormalBasis(matrix([tiny, 0, 0]), [tiny, 1, 1], [null, y, z]), [
      x,
      y,
      z,
    ]);
  });

  test("keeps the represented direction when both other scales are zero", () => {
    assert.deepEqual(recoverSubnormalBasis(matrix([0, -tiny, 0]), [tiny, 0, 0], [null, null, null]), [
      { x: 0, y: -1, z: 0 },
      null,
      null,
    ]);
  });

  test("confirms a present weak column that agrees with the strong cross product", () => {
    const columns = [x, y, z];
    const result = recoverSubnormalBasis(matrix([tiny, 0, 0]), [tiny, 1, 1], columns);
    assert.notEqual(result, columns);
    assert.deepEqual(result, [x, y, z]);
  });

  test("keeps the columns when the weak column opposes the strong cross product", () => {
    const columns = [x, y, z];
    assert.equal(recoverSubnormalBasis(matrix([-tiny, 0, 0]), [tiny, 1, 1], columns), columns);
  });

  test("keeps the columns when the strong axes are not orthogonal", () => {
    const columns = [x, y, { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2 }];
    assert.equal(recoverSubnormalBasis(matrix([tiny, 0, 0]), [tiny, 1, 1], columns), columns);
  });
});
