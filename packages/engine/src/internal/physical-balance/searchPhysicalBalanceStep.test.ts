import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { searchPhysicalBalanceStep } from "./searchPhysicalBalanceStep";

describe("searchPhysicalBalanceStep", () => {
  it("tests maximum reach first and keeps the shortest capturing edge", () => {
    const trials: number[] = [];
    const step = (length: number): IAutoMovieVector3 => {
      trials.push(length);
      return { x: length, y: 0, z: 0 };
    };
    const result = searchPhysicalBalanceStep(4, step, support, TARGET);

    assert.deepEqual(trials.slice(0, 3), [4, 2, 1]);
    assert.deepEqual(result, { x: 2, y: 0, z: 0 });
  });

  it("returns the maximum trial immediately when its support still misses", () => {
    const longest = { x: 1, y: 0, z: 0 };
    const trials: number[] = [];
    const step = (length: number): IAutoMovieVector3 => {
      trials.push(length);
      return longest;
    };
    assert.equal(searchPhysicalBalanceStep(1, step, support, TARGET), longest);
    assert.deepEqual(trials, [1]);
  });
});

const TARGET: IAutoMovieVector3 = { x: 3, y: 0, z: 0 };

function support(step: IAutoMovieVector3): IAutoMovieVector3[] {
  return [
    { x: step.x - 1, y: 0, z: -1 },
    { x: step.x + 1, y: 0, z: -1 },
    { x: step.x + 1, y: 0, z: 1 },
    { x: step.x - 1, y: 0, z: 1 },
  ];
}
