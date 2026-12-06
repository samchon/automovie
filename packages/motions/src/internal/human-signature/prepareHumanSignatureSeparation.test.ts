import type { IAutoMovieMotionHumanSignature, IAutoMovieResolvedBones } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareHumanSignatureSeparation } from "./prepareHumanSignatureSeparation";

describe("prepareHumanSignatureSeparation", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = motionActionContext(body, {}).entry.posture;
  const bones = body.poseResolution.read(prepareAssembleHumanPosture(body)(posture).pose).map();
  const shifted = (x: number): IAutoMovieResolvedBones =>
    bones.map((bone) =>
      bone === undefined
        ? undefined
        : { ...bone, worldPosition: { ...bone.worldPosition, x: bone.worldPosition.x + x } },
    );
  const reader = (subject: string, at: IAutoMovieResolvedBones): IAutoMovieMotionHumanSignature.IReader => ({
    motion: { end: 1, bones: () => () => at },
    subject,
    body,
    yaw: 0,
  });

  test("separates two standing people a few metres apart by nearly that gap", () => {
    const gap = prepareHumanSignatureSeparation(reader("ana", bones), reader("ben", shifted(10)))(0);
    assert.ok(gap > 9 && gap < 10, `${gap}`);
  });

  test("closes as the partner comes nearer", () => {
    const far = prepareHumanSignatureSeparation(reader("ana", bones), reader("ben", shifted(10)))(0);
    const near = prepareHumanSignatureSeparation(reader("ana", bones), reader("ben", shifted(3)))(0);
    assert.ok(near < far);
  });

  test("reads the same separation from either side", () => {
    const a = reader("ana", bones);
    const b = reader("ben", shifted(4));
    assert.equal(prepareHumanSignatureSeparation(a, b)(0), prepareHumanSignatureSeparation(b, a)(0));
  });
});
