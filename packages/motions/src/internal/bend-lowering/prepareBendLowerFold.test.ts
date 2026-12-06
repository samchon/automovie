import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareBendLowerFold } from "./prepareBendLowerFold";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareBendLowerFold", () => {
  test("returns zero when pitch is non-positive and measures non-negative trunk-thigh fold depth when bent", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const upright: IAutoMovieMotionHumanPosture = motionActionContext(
      body,
      {},
    ).entry.posture;
    const fold = prepareBendLowerFold(body);

    assert.equal(
      fold(upright, 0, { strategy: "stoop", pitch: 0, lean: 0 }),
      0,
    );
    assert.equal(
      fold(upright, 0, { strategy: "squat", pitch: -5, lean: 0 }),
      0,
    );

    const gentle: number = fold(upright, 0, {
      strategy: "stoop",
      pitch: 15,
      lean: 0.05,
    });
    const deep: number = fold(upright, 0, {
      strategy: "squat",
      pitch: 80,
      lean: 0.05,
    });
    assert.equal(gentle, 0);
    assert.ok(deep >= 0);
  });
});
