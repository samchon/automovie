import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareFollowPathGroundHeight } from "./prepareFollowPathGroundHeight";

describe("prepareFollowPathGroundHeight", (): void => {
  test("reads a flat floor at zero without a ground", (): void => {
    assert.equal(prepareFollowPathGroundHeight(undefined)(3, 4), 0);
  });

  test("reads a constant height everywhere", (): void => {
    assert.equal(prepareFollowPathGroundHeight(1.5)(-7, 2), 1.5);
  });

  test("reads a terrain function at the point", (): void => {
    const terrain = (x: number, z: number): number => x - 2 * z;
    assert.equal(prepareFollowPathGroundHeight(terrain)(3, 1), 1);
  });
});
