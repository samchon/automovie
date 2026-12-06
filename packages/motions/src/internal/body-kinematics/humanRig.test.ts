import { AutoMovieEngineHumanoidJointAxes, AutoMovieEngineHumanoidRestFrame } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanRig } from "./humanRig";

test("pairs the body's skeleton with the engine's humanoid axes and rest frames", () => {
  const skeleton = { id: "s" };
  const rig = humanRig({ skeleton } as unknown as IAutoMovieMotionHumanBody);
  assert.equal(rig.skeleton, skeleton);
  assert.equal(rig.jointAxes, AutoMovieEngineHumanoidJointAxes);
  assert.equal(rig.restFrames, AutoMovieEngineHumanoidRestFrame);
});
