import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { jumpStateLegOf } from "./jumpStateLegOf";

test("reads the leg's goal from the resolved foot and its bend from the lower leg", () => {
  const foot: IAutoMovieResolvedBone = {
    bone: "leftFoot",
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldPosition: { x: 0.1, y: 0.08, z: 0.2 },
    worldRotation: { x: 0, y: 0.6, z: 0, w: 0.8 },
  };
  const lower: IAutoMovieResolvedBone = {
    bone: "leftLowerLeg",
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldPosition: { x: 0.1, y: 0.5, z: 0.25 },
    worldRotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  assert.deepEqual(jumpStateLegOf(foot, lower), {
    point: foot.worldPosition,
    rotation: foot.worldRotation,
    bend: lower.worldPosition,
  });
});
