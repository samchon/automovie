import type { IAutoMovieMotionHumanBowViolinParams } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanBowViolin } from "./prepareHumanBowViolin";

const PARAMS: IAutoMovieMotionHumanBowViolinParams = {
  bow: "bow",
  violin: "violin",
  string: "string1",
  direction: "down",
  duration: 0.8,
};

describe("prepareHumanBowViolin", () => {
  test("refuses an unheld bow, a two-handed bow hold, a non-positive stroke duration, or an undeclared violin", async () => {
    const body = await humanFixtureBody("m-average");

    assert.throws(
      () => prepareHumanBowViolin(motionActionContext(body, PARAMS)),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.axis === "bow",
    );
    assert.throws(
      () =>
        prepareHumanBowViolin(
          motionActionContext(body, PARAMS, {
            holds: { left: "bow", right: "bow" },
          }),
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.axis === "bow holders",
    );
    assert.throws(
      () =>
        prepareHumanBowViolin(
          motionActionContext(
            body,
            { ...PARAMS, duration: 0 },
            { holds: { right: "bow" } },
          ),
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.axis === "duration",
    );
    assert.throws(
      () =>
        prepareHumanBowViolin(
          motionActionContext(body, PARAMS, { holds: { right: "bow" } }),
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.axis === "violin",
    );
  });
});
