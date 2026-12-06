import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { captureRefusal } from "../../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareBaseLogRoll } from "./prepareBaseLogRoll";

describe("prepareBaseLogRoll", () => {
  test("refuses an entry that is not lying, naming the side it was asked to roll toward", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const toward of ["left", "right"] as const) {
      const props = { type: "halfTurns", halfTurns: 2, toward } as const;
      const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
        prepareBaseLogRoll(motionActionContext(body, props), props),
      );
      assert.equal(refusal?.kind, "base");
      assert.equal(refusal?.axis, "toward");
      assert.equal(refusal?.value, toward);
    }
  });
});
