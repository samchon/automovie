import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { everydayShiftStandingWeight } from "./everydayShiftStandingWeight";

type Params = Parameters<typeof everydayShiftStandingWeight>[0]["params"];

describe("everydayShiftStandingWeight", () => {
  test("lasts the transfer, the hold and the return when each is authored", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const motion = everydayShiftStandingWeight(motionActionContext<Params>(body, { by: 0.05, duration: 0.6, hold: 1.2, returnDuration: 0.4 }));
    assert.ok(nclose(motion.end, 0.6 + 1.2 + 0.4), `${motion.end}`);
    assert.ok(motion.events.some(({ name }) => name === "returned"));
  });

  test("ends on the shifted hold without a return", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const motion = everydayShiftStandingWeight(motionActionContext<Params>(body, { by: -0.04, duration: 0.5, hold: 0.25 }));
    assert.ok(nclose(motion.end, 0.75), `${motion.end}`);
    assert.ok(!motion.events.some(({ name }) => name === "returned"));
  });

  test("refuses a zero shift, a non-positive transfer or return and a negative hold on their axes", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const [params, axis] of [
      [{ by: 0 }, "by"],
      [{ by: 0.05, duration: 0 }, "duration"],
      [{ by: 0.05, hold: -0.1 }, "hold"],
      [{ by: 0.05, returnDuration: 0 }, "returnSeconds"],
    ] as const) {
      const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
        everydayShiftStandingWeight(motionActionContext<Params>(body, params)),
      );
      assert.equal(refusal?.axis, axis);
    }
  });
});
