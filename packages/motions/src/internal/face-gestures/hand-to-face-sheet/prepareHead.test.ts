import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { HEAD } from "./HEAD";
import { prepareHead } from "./prepareHead";

describe("prepareHead", () => {
  test("never flexes less than the measured reading flexion", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const posture: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
    for (const side of ["left", "right"] as const)
      for (const pitch of [0, 20, 45]) assert.ok(prepareHead({ body }, side)({ ...posture, pitch }) >= HEAD, `${side}:${pitch}`);
  });

  test("depends only on the body's own geometry, not on where it stands or faces", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const posture: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
    const head = prepareHead({ body }, "left");
    const here: number = head(posture);
    const moved: number = head({ ...posture, root: AutoMovieEngineVector3.add(posture.root, { x: 2, y: 0.4, z: -1 }) });
    const turned: number = head({ ...posture, yaw: posture.yaw + 120 });
    assert.ok(Math.abs(moved - here) < 1e-9);
    assert.ok(Math.abs(turned - here) < 1e-9);
  });
});
