import type {
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { before, describe, test } from "node:test";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareStandPosture } from "../../locomotion/prepareStandPosture";
import { prepareAcross } from "./prepareAcross";

describe("prepareAcross", () => {
  let body: IAutoMovieMotionHumanBody;
  let still: IAutoMovieResolvedBones;
  let away: IAutoMovieResolvedBones;
  before(async () => {
    body = await humanFixtureBody("m-average");
    const stand = prepareStandPosture(body);
    const pose = (x: number): IAutoMovieResolvedBones =>
      preparePoseBones(body)(prepareResolveHumanPosture(body)(stand({ x, y: 0, z: 0 }, 0)).pose);
    still = pose(0);
    away = pose(2);
  });

  test("finds nothing between two bodies standing two metres apart", () => {
    assert.deepEqual(prepareAcross(body, body)(still, away), []);
  });

  test("reads every pair two bodies in one place pass into, at full depth and second zero", () => {
    const met: IAutoMovieMotionHumanAuditTangle.IPair[] = prepareAcross(body, body)(still, still);
    assert.ok(met.some((pair: IAutoMovieMotionHumanAuditTangle.IPair): boolean => pair.a === "hips"));
    for (const pair of met) {
      assert.ok(pair.depth > 0);
      assert.equal(pair.time, 0);
    }
  });

  test("reads the same pairs on repeated and interleaved reads of one preparation", () => {
    const across = prepareAcross(body, body);
    const met: IAutoMovieMotionHumanAuditTangle.IPair[] = across(still, still);
    assert.deepEqual(across(still, away), []);
    assert.deepEqual(across(still, still), met);
  });
});
