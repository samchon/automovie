import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSkeletonChainMean } from "./humanSkeletonChainMean";

describe("humanSkeletonChainMean", () => {
  test("averages one coordinate over the points", () => {
    const points: [number, number, number][] = [
      [1, 10, -3],
      [3, 20, -5],
      [8, 60, 2],
    ];
    assert.equal(humanSkeletonChainMean(points, 0), 4);
    assert.equal(humanSkeletonChainMean(points, 1), 30);
    assert.equal(humanSkeletonChainMean(points, 2), -2);
  });
});
