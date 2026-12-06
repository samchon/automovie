import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { AutoMovieMotionHumanExpression } from "../../everyday/AutoMovieMotionHumanExpression";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { planHumanPainClutch } from "./planHumanPainClutch";

describe("planHumanPainClutch", () => {
  test("plans a self-grip on sternum and lower back with fixed 0.625 s reach, requested hold, and 0.5 s return", async () => {
    const body = await humanFixtureBody("m-average");
    const chest: IAutoMovieMotionHumanPrepared = planHumanPainClutch(
      motionActionContext<AutoMovieMotionHumanExpression.IPainClutch>(body, {
        site: "chest",
        hand: "right",
        hold: 0.8,
      }),
    );
    assert.ok(Math.abs(chest.end - 1.925) <= 1e-12);
    assert.equal(chest.decisive, "grip");
    assert.ok(chest.contacts.some((c) => c.part === "rightHand" && c.kind === "grip"));

    const back: IAutoMovieMotionHumanPrepared = planHumanPainClutch(
      motionActionContext<AutoMovieMotionHumanExpression.IPainClutch>(body, {
        site: "back",
        hand: "left",
        hold: 0.5,
      }),
    );
    assert.ok(Math.abs(back.end - 1.625) <= 1e-12);
    assert.ok(back.contacts.some((c) => c.part === "leftHand"));
  });

  test("refuses an occupied hand on axis 'hand' and a negative hold duration", async () => {
    const body = await humanFixtureBody("m-average");
    const occupied = motionActionContext<AutoMovieMotionHumanExpression.IPainClutch>(
      body,
      { site: "temple", hand: "right" },
      { holds: { right: "cup" } },
    );
    assert.throws(
      () => planHumanPainClutch(occupied),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "affordance" &&
        error.axis === "hand",
    );
    assert.throws(
      () =>
        planHumanPainClutch(
          motionActionContext<AutoMovieMotionHumanExpression.IPainClutch>(body, {
            site: "neck",
            hold: -0.2,
          }),
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.kind === "parameter",
    );
  });
});
