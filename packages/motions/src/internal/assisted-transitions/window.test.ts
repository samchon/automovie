import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { window } from "./window";

describe("window", () => {
  async function phases(lift: number, setDown: number) {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {}, { seed: "carried-window", base: { kind: "standing" } });
    return AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lift", length: lift, fixed: true },
        { name: "held", length: 1, fixed: true },
        { name: "setDown", length: setDown, fixed: true },
      ],
    });
  }

  test("couples from the hold to the set-down, reaching over the lift and letting go over the set-down", async () => {
    const timed = await phases(0.4, 0.6);
    assert.deepEqual(window(timed), { phases: timed, start: "held", end: "setDown", reach: "start", back: "end" });
  });

  test("names no reach for an instant lift and no let-go for an instant set-down", async () => {
    const timed = await phases(0, 0);
    assert.deepEqual(window(timed), { phases: timed, start: "held", end: "setDown" });
    const lifted = await phases(0.4, 0);
    assert.deepEqual(window(lifted), { phases: lifted, start: "held", end: "setDown", reach: "start" });
  });
});
