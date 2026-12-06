import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanHeadTilt } from "@automovie/interface";

import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { everydayHeadTilt } from "./everydayHeadTilt";

describe("everydayHeadTilt", () => {
  test("lasts the authored seconds, 0.9 when absent, as an overlay", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const [params, seconds] of [
      [{ degrees: 12 }, 0.9],
      [{ degrees: -20, duration: 1.5 }, 1.5],
    ] as const) {
      const motion = everydayHeadTilt(motionActionContext<IAutoMovieMotionHumanHeadTilt>(body, params));
      assert.ok(nclose(motion.end, seconds), `${motion.end}`);
    }
  });

  test("refuses a tilt beyond 20 degrees and a stroke shorter than 0.6 s on their axes", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const [params, axis] of [
      [{ degrees: 21 }, "degrees"],
      [{ degrees: -25 }, "degrees"],
      [{ degrees: 5, duration: 0.5 }, "seconds"],
    ] as const) {
      const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
        everydayHeadTilt(motionActionContext<IAutoMovieMotionHumanHeadTilt>(body, params)),
      );
      assert.equal(refusal?.axis, axis);
    }
  });
});
