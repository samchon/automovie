import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanCrouch } from "@automovie/interface";

import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { everydayCrouch } from "./everydayCrouch";

describe("everydayCrouch", () => {
  test("lengthens by exactly the added hold, descent and ascent unchanged", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const depth of ["partial", "full"] as const) {
      const one = everydayCrouch(motionActionContext<IAutoMovieMotionHumanCrouch.IParams>(body, { depth }));
      const three = everydayCrouch(motionActionContext<IAutoMovieMotionHumanCrouch.IParams>(body, { depth, hold: 3 }));
      assert.ok(nclose(three.end - one.end, 2), `${depth}: ${three.end} - ${one.end}`);
    }
  });

  test("refuses a negative hold on its axis", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      everydayCrouch(motionActionContext<IAutoMovieMotionHumanCrouch.IParams>(body, { hold: -0.5 })),
    );
    assert.equal(refusal?.axis, "hold");
  });
});
