import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareProjectedHumanFrameInclude } from "./prepareProjectedHumanFrameInclude";

test("includes a bone and every ancestor up to the root", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const set: Set<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>();
  prepareProjectedHumanFrameInclude(body, set, "leftLowerLeg");
  assert.deepEqual([...set], ["leftLowerLeg", "leftUpperLeg", "hips"]);
});

test("stops at the first ancestor already included", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const set: Set<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>(["leftUpperLeg"]);
  prepareProjectedHumanFrameInclude(body, set, "leftFoot");
  assert.deepEqual([...set], ["leftUpperLeg", "leftFoot", "leftLowerLeg"]);
});
