import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { AutoMovieMotionHumanAquatic } from "../../sport/AutoMovieMotionHumanAquatic";
import { aquaticFloating } from "./aquaticFloating";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("aquaticFloating", () => {
  test("refuses non-immersed entry or an occupied hand before planning", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const params: Omit<AutoMovieMotionHumanAquatic.ISurfaceInPlace, "kind"> = {
      water: { surface: 1.5 },
      cycles: 1,
    };
    assert.throws(
      () => aquaticFloating(motionActionContext(body, params)),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.kind === "base",
    );
    assert.throws(
      () =>
        aquaticFloating(
          motionActionContext(body, params, {
            base: { kind: "immersed" },
            holds: { left: "buoy" },
          }),
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "affordance" &&
        error.axis === "leftHand",
    );
  });

  test("prepares an immersed back-float plan with positive duration and swim cuts", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const plan = aquaticFloating(
      motionActionContext(
        body,
        { water: { surface: 1.5 }, cycles: 2 },
        { base: { kind: "immersed" } },
      ),
    );
    assert.ok(plan.end > 0);
    assert.ok(plan.tracks.length > 0);
    assert.ok(plan.interrupts.swim !== undefined && plan.interrupts.swim.length > 0);
  });
});
