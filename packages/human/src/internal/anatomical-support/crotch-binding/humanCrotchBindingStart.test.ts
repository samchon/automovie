import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanCrotchBindingStart } from "./humanCrotchBindingStart";

const DOWN: AutoMovieVector3Tuple = [0, -1, 0];

describe("humanCrotchBindingStart", () => {
  test("sends the initial release plane down the directed thigh", () => {
    const ramp = humanCrotchBindingStart([0.125, 1, 0], DOWN, 0.125);
    for (const axis of [0, 1, 2] as const)
      assert.ok(Math.abs(ramp.at[axis] - [0.125, 0.7875, 0][axis]!) <= 1e-12);
    assert.deepEqual(ramp.normal, DOWN);
    assert.equal(ramp.half, 0.075);
  });
});
