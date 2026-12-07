import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { keepStepMediumPlan } from "./keepStepMediumPlan";
import { walkWalking } from "../locomotion/walkWalking";
import { prepareStepMedium } from "./prepareStepMedium";

describe("prepareStepMedium", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const baseGait = walkWalking(0.25);

  test("returns unchanged gait and identity apply when media is empty or travel distance is zero", () => {
    const empty = prepareStepMedium(context, [])(
      baseGait,
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 2 },
    );
    assert.equal(empty.gait, baseGait);
    assert.equal(empty.apply, keepStepMediumPlan);

    const zeroDist = prepareStepMedium(context, [{ type: "sand", depth: 0.05 }])(
      baseGait,
      { x: 1, y: 0, z: 1 },
      { x: 1, y: 0, z: 1 },
    );
    assert.equal(zeroDist.gait, baseGait);
    assert.equal(zeroDist.apply, keepStepMediumPlan);
  });

  test("scales Froude number by sand terrain factor (1 / 2.1), raises swing lift by sink depth, and leans into headwind", () => {
    const sandAndWind = prepareStepMedium(context, [
      { type: "sand", depth: 0.05 },
      { type: "wind", velocity: { x: 0, y: 0, z: -12 } },
    ])(baseGait, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 4 });

    // pace = 1 / sqrt(2.1) => froude = 0.25 / 2.1.
    assert.ok(nclose(sandAndWind.gait.froude, 0.25 / 2.1, 1e-12));
    assert.ok(
      nclose(
        sandAndWind.gait.lift,
        baseGait.lift + 0.05 / body.measure.hipHeight,
        1e-12,
      ),
    );
    assert.ok((sandAndWind.gait.toeClearance ?? 0) > 0.05);

    const plan: IAutoMovieMotionHumanActionPlan = {
      end: 2,
      events: [{ name: "leftHeelStrike1", time: 0.5 }],
      contacts: [],
      posture: () => context.entry.posture,
    };
    const leaned = sandAndWind.apply(plan);
    // Walking +Z into a -Z headwind pitches the trunk forward (> entry pitch) at mid-plan and 0 at ends.
    assert.ok(leaned.posture(1).pitch > context.entry.posture.pitch + 0.5);
    assert.ok(nclose(leaned.posture(0).pitch, context.entry.posture.pitch, 1e-12));
    assert.ok(nclose(leaned.posture(2).pitch, context.entry.posture.pitch, 1e-12));
  });

  test("refuses out-of-range depths and unsupported friction bounds", () => {
    assert.throws(
      () => prepareStepMedium(context, [{ type: "ice", depth: 0.01 }]),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "medium.depth",
    );
    assert.throws(
      () => prepareStepMedium(context, [{ type: "sand", depth: 0.02, friction: 0.4 }]),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "medium.friction",
    );
  });
});
