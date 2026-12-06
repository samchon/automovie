import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { AutoMovieMotionHumanBalanceWalk } from "../../exercise/AutoMovieMotionHumanBalanceWalk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAuthoredBalanceWalk } from "./prepareAuthoredBalanceWalk";

describe("prepareAuthoredBalanceWalk", () => {
  test("refuses invalid phase clocks, unheld poles, and undeclared beam props", async () => {
    const body = await humanFixtureBody("m-average");
    const stepTarget = {
      position: { x: 0, y: 0.2, z: 0.4 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };

    assert.throws(
      () =>
        prepareAuthoredBalanceWalk(
          motionActionContext<AutoMovieMotionHumanBalanceWalk.Params>(body, {
            type: "footwork",
            on: "beam",
            phases: [{ name: "step", length: 0 }],
            steps: [
              {
                side: "left",
                start: "start",
                land: "end",
                target: stepTarget,
              },
            ],
          }),
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.kind === "parameter",
    );

    assert.throws(
      () =>
        prepareAuthoredBalanceWalk(
          motionActionContext<AutoMovieMotionHumanBalanceWalk.Params>(body, {
            type: "footwork",
            on: "beam",
            pole: "pole",
            phases: [{ name: "step", length: 0.8 }],
            steps: [
              {
                side: "left",
                start: "start",
                land: "end",
                target: stepTarget,
              },
            ],
          }),
        ),
      AutoMovieMotionHumanRefusal,
    );
  });
});
