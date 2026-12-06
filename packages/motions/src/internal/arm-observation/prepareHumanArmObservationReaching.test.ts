import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanArmObservationReaching } from "./prepareHumanArmObservationReaching";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanArmObservationReaching", () => {
  test("increases monotonically with arm travel and ignores an existing goal on the measured arm", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const posture: IAutoMovieMotionHumanPosture = motionActionContext(
      body,
      {},
    ).entry.posture;
    const read = prepareHumanArmObservationReaching(body, "right");

    const rest: IAutoMovieMotionHumanArmClearance.IArm = {
      upper: [0, 0, 0],
      lower: [0, 0, 0],
      hand: [0, 0, 0],
    };
    const small: IAutoMovieMotionHumanArmClearance.IArm = {
      upper: [15, 0, 0],
      lower: [20, 0, 0],
      hand: [0, 0, 0],
    };
    const large: IAutoMovieMotionHumanArmClearance.IArm = {
      upper: [80, 0, 0],
      lower: [90, 0, 0],
      hand: [0, 0, 0],
    };

    const tZero: number = read(posture, rest, rest);
    const tSmall: number = read(posture, rest, small);
    const tLarge: number = read(posture, rest, large);
    assert.ok(tZero >= 0);
    assert.ok(tSmall > tZero);
    assert.ok(tLarge > tSmall);

    const postureWithOwnGoal: IAutoMovieMotionHumanPosture = {
      ...posture,
      limbs: {
        ...posture.limbs,
        rightArm: {
          point: { x: 0.4, y: 1.2, z: 0.4 },
          bend: { x: 0.4, y: 1.0, z: 0.1 },
        },
      },
    };
    assert.ok(Math.abs(read(postureWithOwnGoal, rest, large) - tLarge) < 1e-9);
  });
});
