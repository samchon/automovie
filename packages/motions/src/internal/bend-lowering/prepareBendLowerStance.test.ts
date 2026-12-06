import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareBendLowerStance } from "./prepareBendLowerStance";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareBendLowerStance", () => {
  test("returns posture unchanged when both legs already have goals and reopens missing leg goals from entry", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const entry: IAutoMovieMotionHumanEntryState = motionActionContext(
      body,
      {},
    ).entry;
    const restore = prepareBendLowerStance(body, {
      posture: entry.posture,
      feet: entry.feet,
    });

    const reopened: IAutoMovieMotionHumanPosture = restore({
      ...entry.posture,
      limbs: {},
    });
    assert.ok(reopened.limbs.leftLeg !== undefined);
    assert.ok(reopened.limbs.rightLeg !== undefined);

    assert.equal(restore(reopened), reopened);

    const customLeft = {
      point: { x: -0.2, y: 0.1, z: 0.1 },
      bend: { x: -0.2, y: 0.5, z: 0.25 },
    };
    const partial: IAutoMovieMotionHumanPosture = restore({
      ...entry.posture,
      limbs: { leftLeg: customLeft },
    });
    assert.equal(partial.limbs.leftLeg, customLeft);
    assert.ok(partial.limbs.rightLeg !== undefined);
  });
});
