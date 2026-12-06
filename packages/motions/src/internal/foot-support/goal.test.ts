import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { goal } from "./goal";

describe("goal", () => {
  test("plants a foot where it stands, bent toward its knee, in its own rotation", () => {
    const foot = {
      worldPosition: { x: 0.1, y: 0.08, z: 0.2 },
      worldRotation: { x: 0, y: 0.1, z: 0, w: 0.995 },
    } as IAutoMovieResolvedBone;
    const knee = {
      worldPosition: { x: 0.1, y: 0.5, z: 0.25 },
      worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    } as IAutoMovieResolvedBone;
    const planted = goal(foot, knee);
    assert.deepEqual(planted, {
      point: foot.worldPosition,
      bend: knee.worldPosition,
      rotation: foot.worldRotation,
      planted: true,
    });
    assert.equal(planted.point, foot.worldPosition);
  });
});
