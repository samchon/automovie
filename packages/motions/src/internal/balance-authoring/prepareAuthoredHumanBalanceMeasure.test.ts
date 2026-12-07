import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareAuthoredHumanBalanceMeasure } from "./prepareAuthoredHumanBalanceMeasure";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareAuthoredHumanBalanceMeasure", () => {
  test("reports positive standing stability margin and shifts extrapolated centre along horizontal velocity", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(body, {});
    const posture = context.entry.posture;
    const measure = prepareAuthoredHumanBalanceMeasure(context);

    const quiet = measure({ posture });
    assert.ok(quiet.margin > 0);
    assert.ok(quiet.support.points.length >= 3);

    // Forward velocity pushes extrapolated COM ahead (+Z) and reduces margin toward/past the toe edge.
    const moving = measure({ posture, velocity: { x: 0, y: 0, z: 1.5 } });
    assert.ok(moving.extrapolated.z > quiet.extrapolated.z);
    assert.ok(moving.margin < quiet.margin);
  });
});
