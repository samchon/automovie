import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionTarget,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Keep the mechanism's stroke and grip window on its action clock.
 *
 * Scenarios:
 *
 * 1. A button, knob, slider and hinge declare their stroke and contact windows.
 * 2. A hinge without a line is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the timed mechanisms and the hinge refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Reads mechanism clocks and grip windows from the prepared authoring command.
 * @evidence contracts/development/testing.md#independent-expectations Derives stroke durations from the stated paces and checks the grip from stroke start to relaxation.
 */
export async function test_motions_authoring_grip_operate(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const at: IAutoMovieMotionTarget = {
    kind: "point",
    frame: "world",
    at: { x: 0.23, y: 1.3, z: 0.24 },
  };
  const hinge: IAutoMovieMotionTarget = {
    kind: "point",
    frame: "world",
    at: { x: 0.38, y: 0, z: 0.24 },
  };
  const cases: readonly ICase[] = [
    { mechanism: { kind: "button", at }, stroke: 0.25 },
    { mechanism: { kind: "knob", at, turn: 30 }, stroke: 30 / 180 },
    { mechanism: { kind: "slider", at, travel: 0.04 }, stroke: 0.04 / 0.4 },
    {
      mechanism: { kind: "hinge", at, hinge, swing: 30 },
      stroke: ((Math.PI / 6) * 0.15) / 0.6,
    },
  ];
  for (const example of cases) {
    const props: IAutoMovieMotionHumanOperate.IParams = {
      kind: example.mechanism,
    };
    const shared: IAutoMovieMotionHumanGrip.IOperation =
      AutoMovieMotionHumanGrip.operate(context, props);
    const start: number = second(shared, "strokeStart");
    const end: number = second(shared, "strokeEnd");
    const relax: number = second(shared, "relax");
    const name: string = example.mechanism.kind;
    TestValidator.predicate(
      `${name} keeps its stroke duration and contact interval`,
      nclose(end - start, example.stroke, 1e-12) &&
        second(shared, "ready") < start &&
        end < relax &&
        shared.contacts.some(
          (entry) =>
            entry.kind === "grip" &&
            entry.part === "rightHand" &&
            nclose(entry.start * shared.end, start, 1e-12) &&
            nclose(entry.end * shared.end, relax, 1e-12),
        ),
    );
  }

  assert.throws(
    () =>
      AutoMovieMotionHumanGrip.operate(context, {
        kind: { kind: "hinge", at, swing: 30 },
      }),
    (error) =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "affordance" &&
      error.axis === "kind",
  );
}

interface ICase {
  mechanism: IAutoMovieMotionHumanOperate.IMechanism;
  stroke: number;
}

function second(
  plan: IAutoMovieMotionHumanGrip.IOperation,
  event: string,
): number {
  return plan.events.find((entry) => entry.name === event)!.time;
}
