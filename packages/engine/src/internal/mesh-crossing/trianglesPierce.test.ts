import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { trianglesPierce } from "./trianglesPierce";

const FLOOR: number[][] = [
  [0, 0, 0],
  [2, 0, 0],
  [0, 2, 0],
];

describe("trianglesPierce", () => {
  test("finds an edge of either triangle through the other", () => {
    // A vertical triangle whose bottom edge stands below the floor's interior.
    const wall: number[][] = [
      [0.5, 0.25, -1],
      [0.5, 0.75, -1],
      [0.5, 0.5, 1],
    ];
    assert.equal(trianglesPierce(FLOOR, wall, 0), true);
    assert.equal(trianglesPierce(wall, FLOOR, 0), true);
  });

  test("ignores triangles that only share a corner or stand apart", () => {
    const fan: number[][] = [
      [0, 0, 0],
      [0, -1, 1],
      [-1, 0, -1],
    ];
    assert.equal(trianglesPierce(FLOOR, fan, 0), false);
    const above: number[][] = [
      [0, 0, 1],
      [1, 0, 1],
      [0, 1, 2],
    ];
    assert.equal(trianglesPierce(FLOOR, above, 0), false);
  });

  test("lets the classifier refuse every witness", () => {
    const wall: number[][] = [
      [0.5, 0.25, -1],
      [0.5, 0.75, -1],
      [0.5, 0.5, 1],
    ];
    assert.equal(trianglesPierce(FLOOR, wall, 0, () => false), false);
  });
});
