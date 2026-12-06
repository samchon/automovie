import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { planHumanSelfAction } from "./planHumanSelfAction";

/**
 * The roll's phases: 0.4 s to prepare, one second an orbit, a 0.15 s still
 * hold and a 0.4 s recovery, all scaled together by the clock's tempo.
 */
describe("planHumanSelfAction", () => {
  test("gives each orbit one second against the 0.4 s preparation, and one peak cue each", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const plan: IAutoMovieMotionHumanPrepared = planHumanSelfAction(
      motionActionContext(body, { kind: "neckRoll", count: 3 }),
    );
    const start: number = time(plan, "strokeStart");
    const end: number = time(plan, "strokeEnd");
    const recover: number = time(plan, "recover");
    assert.ok(nclose((end - start) / start, 3 / 0.4));
    assert.ok(nclose((recover - end) / start, 0.15 / 0.4));
    assert.ok(nclose((plan.end - recover) / start, 1));
    assert.equal(plan.events.filter(({ name }): boolean => name === "rollPeak").length, 3);
    assert.equal(plan.decisive, "strokeStart");
    assert.equal(plan.overlay, true);
    assert.equal(plan.interrupts.stand?.[0]?.window.start, "recover");
  });

  test("orbits twice by default", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const plan: IAutoMovieMotionHumanPrepared = planHumanSelfAction(
      motionActionContext(body, { kind: "shoulderRoll" }),
    );
    assert.equal(plan.events.filter(({ name }): boolean => name === "rollPeak").length, 2);
  });

  test("refuses a count that is not an integer", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () => planHumanSelfAction(motionActionContext(body, { kind: "neckRoll", count: 1.5 })),
    );
    assert.equal(refusal?.axis, "count");
  });
});

function time(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  const event: { time: number } | undefined = plan.events.find(
    (item): boolean => item.name === name,
  );
  assert.ok(event, name);
  return event.time;
}
