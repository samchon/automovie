import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanTrunkResolve } from "../trunk-pose/prepareHumanTrunkResolve";
import { requireHeldStrokeReach } from "./requireHeldStrokeReach";

describe("requireHeldStrokeReach", () => {
  test("accepts empty targets without evaluating arm reach, admits wrist points inside upperArm + forearm, and refuses targets whose lever-shifted wrist exceeds reach", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext<object> =
      motionActionContext(body, {});
    const shoulder: IAutoMovieVector3 = prepareHumanTrunkResolve(body, [
      "rightUpperArm",
    ])(context.entry.posture)[AutoMovieEngineBoneIndex.rightUpperArm]!
      .worldPosition;
    const armLimit: number = body.measure.upperArm + body.measure.forearm;
    const lever: IAutoMovieVector3 = { x: 0, y: 0, z: 0.25 };

    requireHeldStrokeReach(context, "right", [], { x: 99, y: 99, z: 99 });

    const insideTarget: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      shoulder,
      { x: 0, y: 0, z: armLimit * 0.8 + lever.z },
    );
    requireHeldStrokeReach(context, "right", [insideTarget], lever);

    const beyondTarget: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      shoulder,
      { x: 0, y: 0, z: armLimit + 0.05 + lever.z },
    );
    assert.throws(
      (): void =>
        requireHeldStrokeReach(context, "right", [insideTarget, beyondTarget], lever),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.kind === "reach" &&
        err.axis === "prop" &&
        typeof err.value === "number" &&
        Math.abs(err.value - (armLimit + 0.05)) < 1e-6,
    );
  });
});
