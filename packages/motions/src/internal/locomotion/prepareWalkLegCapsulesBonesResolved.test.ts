import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareWalkLegCapsulesBonesResolved } from "./prepareWalkLegCapsulesBonesResolved";

test("resolves a bone at the world place with one rotation for local and world", () => {
  const position: IAutoMovieVector3 = { x: 0.1, y: 0.5, z: 0.2 };
  const rotation: IAutoMovieQuaternion = { x: 0, y: 0.6, z: 0, w: 0.8 };
  assert.deepEqual(prepareWalkLegCapsulesBonesResolved("leftLowerLeg", position, rotation), {
    bone: "leftLowerLeg",
    localRotation: rotation,
    worldPosition: position,
    worldRotation: rotation,
  });
});
