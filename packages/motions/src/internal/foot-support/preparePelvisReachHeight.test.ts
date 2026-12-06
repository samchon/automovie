import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFrameTurn } from "../reference-frames/humanFrameTurn";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";
import { PELVIS_REACH_STRAIGHT } from "./PELVIS_REACH_STRAIGHT";
import { preparePelvisReachHeight } from "./preparePelvisReachHeight";

describe("preparePelvisReachHeight", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const hipJoints = prepareHipJoints(body);
  const reachHeight = preparePelvisReachHeight(body);
  // The hips asked at 0.95 m over the origin, facing +Z.
  const hips: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0 };
  const reach: number = PELVIS_REACH_STRAIGHT * (body.measure.thigh + body.measure.shank);
  const hip = (height: number): Record<AutoMovieHumanSide, IAutoMovieVector3> =>
    hipJoints(
      AutoMovieEngineVector3.subtract(
        { ...hips, y: height },
        AutoMovieEngineQuaternion.rotateVector(humanFrameTurn(0), body.rest[AutoMovieEngineBoneIndex.hips]!),
      ),
      humanFrameTurn(0),
    );
  const under: IAutoMovieVector3 = { ...hip(0.95).left, y: 0 };

  test("keeps the asked height with no ankle", () => {
    assert.equal(reachHeight(hips, 0, {}), 0.95);
  });

  test("lowers the hip joint to the near-straight leg's reach above an ankle under it", () => {
    assert.ok(nclose(hip(reachHeight(hips, 0, { left: under })).left.y, reach, 1e-9));
  });

  test("lowers it by Pythagoras over an ankle ahead", () => {
    const ahead: IAutoMovieVector3 = { ...under, z: under.z + 0.3 };
    assert.ok(nclose(hip(reachHeight(hips, 0, { left: ahead })).left.y, Math.sqrt(reach * reach - 0.09), 1e-9));
  });

  test("lowers nothing for an ankle out of reach horizontally", () => {
    assert.equal(reachHeight(hips, 0, { left: { ...under, z: under.z + reach + 0.1 } }), 0.95);
  });
});
