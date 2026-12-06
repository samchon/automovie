import type { IAutoMovieMotionHumanGrasp } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { prepareHumanClaspCandidateFrames } from "./prepareHumanClaspCandidateFrames";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";

describe("prepareHumanClaspCandidateFrames", async () => {
  const body = await humanFixtureBody("m-average");
  const standing = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});
  const resolve = prepareResolveHumanPosture(body);
  /** A fit whose left upper arm is flexed forward by `flexion` from hanging, missing by `miss` millimetres. */
  const reach = (flexion: number, miss: number): IAutoMovieMotionHumanGrasp.IReach =>
    ({
      miss,
      pose: resolve({ ...standing, limbs: {}, joints: { ...standing.joints, leftUpperArm: [flexion, 0, 0] } }).pose,
    }) as unknown as IAutoMovieMotionHumanGrasp.IReach;
  const candidates = prepareHumanClaspCandidateFrames(body, "left", 5, [45, 90, 180]);

  test("keeps every fit when none reaches the clasp", () => {
    const result = candidates([reach(10, 9), reach(120, 7)]);
    assert.deepEqual(result.indices, [0, 1]);
    assert.equal(result.bones.length, 2);
  });

  test("keeps the reaching fits in the lowest upper-arm band they attain, in turn order", () => {
    const result = candidates([reach(120, 1), reach(10, 9), reach(20, 2), reach(15, 0)]);
    assert.deepEqual(result.indices, [2, 3]);
    assert.equal(result.bones.length, 2);
  });
});
