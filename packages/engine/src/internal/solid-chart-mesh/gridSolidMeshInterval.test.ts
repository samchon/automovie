import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { gridSolidMeshInterval } from "./gridSolidMeshInterval";

describe("gridSolidMeshInterval", () => {
  const values: number[] = [0, 1, 2, 4];

  test("locates the interval that holds a value", () => {
    assert.equal(gridSolidMeshInterval(values, 0.5), 0);
    assert.equal(gridSolidMeshInterval(values, 1.5), 1);
    assert.equal(gridSolidMeshInterval(values, 3), 2);
  });

  test("places an interior grid value at the start of its upper interval", () => {
    assert.equal(gridSolidMeshInterval(values, 1), 1);
    assert.equal(gridSolidMeshInterval(values, 2), 2);
  });

  test("clamps values outside the grid to the end intervals", () => {
    assert.equal(gridSolidMeshInterval(values, -1), 0);
    assert.equal(gridSolidMeshInterval(values, 4), 2);
    assert.equal(gridSolidMeshInterval(values, 10), 2);
  });

  test("reads the periodic wrap interval from the last value on", () => {
    assert.equal(gridSolidMeshInterval(values, 4, true), 3);
    assert.equal(gridSolidMeshInterval(values, 5, true), 3);
    assert.equal(gridSolidMeshInterval(values, 3, true), 2);
  });
});
