import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanStand } from "@automovie/interface";

import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { everydayStand } from "./everydayStand";

describe("everydayStand", () => {
  test("holds for the authored seconds, 1.5 when absent", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const [params, hold] of [
      [{}, 1.5],
      [{ hold: 3 }, 3],
      [{ hold: 0.2 }, 0.2],
    ] as const) {
      const motion = everydayStand(motionActionContext<IAutoMovieMotionHumanStand.IParams>(body, params), "left");
      assert.ok(nclose(motion.end, hold), `${motion.end} for ${hold}`);
    }
  });

  test("refuses a hold that is not positive on its axis", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const hold of [0, -1]) {
      const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
        everydayStand(motionActionContext<IAutoMovieMotionHumanStand.IParams>(body, { hold }), "right"),
      );
      assert.equal(refusal?.axis, "hold");
    }
  });
});
