import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { everydayGesture } from "./everydayGesture";

describe("everydayGesture", () => {
  test("prepares, strokes, holds 0.25 s and retracts a nod, and lets a gesture follow from retraction", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const params: IAutoMovieMotionHumanGesture.IParams = { kind: "nod", count: 1, hold: 0.25 };
    const plan: IAutoMovieMotionHumanPrepared = everydayGesture(motionActionContext(body, params));
    assert.deepEqual(
      plan.events.map(({ name }): string => name),
      ["prepare", "strokeStart", "strokeEnd", "retract"],
    );
    const [prepare, start, end, retract] = plan.events;
    assert.ok(nclose(prepare!.time, 0));
    assert.ok(prepare!.time < start!.time && start!.time < end!.time);
    assert.ok(nclose(retract!.time - end!.time, 0.25));
    assert.ok(retract!.time < plan.end);
    assert.equal(plan.interrupts.gesture?.[0]?.window.start, "retract");
    assert.equal(plan.overlay, true);
  });
});
