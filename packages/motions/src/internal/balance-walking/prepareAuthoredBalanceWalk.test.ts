import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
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
                leave: "start",
                time: "end",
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
                leave: "start",
                time: "end",
                target: stepTarget,
              },
            ],
          }),
        ),
      Error,
    );
  });
});
