import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { AutoMovieMotionHumanAquatic } from "../../sport/AutoMovieMotionHumanAquatic";
import { aquaticTreadWater } from "./aquaticTreadWater";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("aquaticTreadWater", () => {
  test("refuses non-immersed entry or a busy right hand before planning", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const params: Omit<AutoMovieMotionHumanAquatic.ISurfaceInPlace, "kind"> = {
      water: { surface: 1.5 },
      cycles: 1,
    };
    assert.throws(
      () => aquaticTreadWater(motionActionContext(body, params)),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.kind === "base",
    );
    assert.throws(
      () =>
        aquaticTreadWater(
          motionActionContext(body, params, {
            base: { kind: "immersed" },
            holds: { right: "ring" },
          }),
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "affordance" &&
        error.axis === "rightHand",
    );
  });

  test("prepares an upright tread-water plan whose duration scales proportionally with cycle count", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const one = aquaticTreadWater(
      motionActionContext(
        body,
        { water: { surface: 1.5 }, cycles: 1 },
        { base: { kind: "immersed" } },
      ),
    );
    const two = aquaticTreadWater(
      motionActionContext(
        body,
        { water: { surface: 1.5 }, cycles: 2 },
        { base: { kind: "immersed" } },
      ),
    );
    assert.ok(one.end > 0);
    assert.ok(Math.abs(two.end - 2 * one.end) <= 1e-9);
    assert.ok(one.tracks.length > 0);
  });
});
