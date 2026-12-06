import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareFollowPathBlendYaw } from "./prepareFollowPathBlendYaw";

describe("prepareFollowPathBlendYaw", (): void => {
  test("blends linearly between two headings", (): void => {
    const blend = prepareFollowPathBlendYaw(10, 50);
    assert.equal(blend(0), 10);
    assert.equal(blend(0.25), 20);
    assert.equal(blend(1), 50);
  });

  test("turns the short way across the 180 degree seam", (): void => {
    // 170 to -170 is a 20 degree left turn, not 340 to the right.
    const blend = prepareFollowPathBlendYaw(170, -170);
    assert.equal(blend(0.5), 180);
    assert.equal(blend(1), 190);
  });

  test("turns a half turn as -180", (): void => {
    assert.equal(prepareFollowPathBlendYaw(0, 180)(1), -180);
  });
});
