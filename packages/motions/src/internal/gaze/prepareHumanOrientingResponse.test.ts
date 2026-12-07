import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanOrientingResponse } from "./prepareHumanOrientingResponse";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

const HOLD_RANGE = {
  key: "look.hold",
  novice: 0.4,
  elite: 0.4,
  unit: "s" as const,
  source: { type: "provisional" as const, missing: "test hold" },
};

describe("prepareHumanOrientingResponse", () => {
  test("places react, turn, and track phases in order and fits them within an explicit duration", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(body, {}, { seed: "orient-unit" });
    const target = {
      type: "world" as const,
      transform: {
        position: { x: 1.5, y: 1.6, z: 3 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };

    const uncued = prepareHumanOrientingResponse(context, {
      target,
      hold: HOLD_RANGE,
    });
    assert.equal(uncued.phases.time("turn"), 0);
    assert.ok(uncued.phases.time("track") > 0);
    assert.ok(nclose(uncued.phases.end - uncued.phases.time("track"), 0.4, 1e-6));

    // Fixed duration bounds the entire orienting clock exactly.
    const fitted = prepareHumanOrientingResponse(context, {
      target,
      hold: HOLD_RANGE,
      cue: "signal",
      duration: 1.2,
    });
    assert.ok(fitted.phases.time("turn") > 0);
    assert.ok(nclose(fitted.phases.end, 1.2, 1e-9));
  });

  test("refuses an uncued target outside the declared field of view and non-positive duration", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(body, {});
    const behind = {
      type: "world" as const,
      transform: {
        position: { x: 0, y: 1.6, z: -3 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    assert.throws(
      () =>
        prepareHumanOrientingResponse(context, {
          target: behind,
          hold: HOLD_RANGE,
          field: 60,
        }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "yaw",
    );
    assert.throws(
      () =>
        prepareHumanOrientingResponse(context, {
          target: {
            type: "world",
            transform: {
              position: { x: 0, y: 1.6, z: 3 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
          hold: HOLD_RANGE,
          duration: 0,
        }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "duration",
    );
  });
});
