import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pin the first swing and displayed landing of an authored running lead.
 *
 * Scenarios:
 * 1. The left and right lead requests each release and land their selected
 *    foot first on a straight route, after a half-second opening hold.
 * 2. The placed landing matches the measured ankle. Repeated reads of the
 *    swing match after reading the landing and opening hold.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names both lead choices, the phase placement and the replay.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the public Step commands and evaluator with a standing entry.
 * @evidence contracts/development/testing.md#independent-expectations The requested side determines the sole first swing on a straight route. The authored opening hold adds exactly half a second to each measured landing time.
 */
export async function test_motions_authoring_step_locomote_lead(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const wait: number = 0.5;
  for (const lead of ["left", "right"] as const) {
    const request: IAutoMovieMotionHumanStep.IMeasureLocomote = {
      mode: "run",
      path: [{ x: 0, y: 0, z: 3 }],
      lead,
    };
    const measure: IAutoMovieMotionHumanStep.ILocomoteMeasure =
      AutoMovieMotionHumanStep.measureLocomote(context, request);
    assert.ok(measure.success, measure.success ? undefined : measure.reason);
    const landing: IAutoMovieMotionHumanStep.ILocomoteFootfall = measure.footfalls[0]!;
    assert.equal(landing.side, lead);

    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "wait", length: wait, fixed: true, event: false },
        {
          name: "travel",
          length: measure.duration + 0.2,
          fixed: true,
          event: false,
        },
      ],
    });
    const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
      context,
      {
        phases,
        base: AutoMovieMotionHumanStep.locomote(context, {
          ...request,
          phases,
          start: "travel",
          end: "end",
        }),
        parts: [],
      },
    );
    const lift: IAutoMovieMotionEvent = motion.events.find(({ name }) =>
      /ToeOff\d+$/.test(name),
    )!;
    const strike: IAutoMovieMotionEvent = motion.events.find(({ name }) =>
      /HeelStrike\d+$/.test(name),
    )!;
    assert.ok(lift.name.startsWith(lead) && strike.name.startsWith(lead));
    assert.ok(lift.time >= wait && lift.time < strike.time);
    assert.ok(nclose(strike.time, wait + landing.time, 1e-8));

    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const swing: number = (lift.time + strike.time) / 2;
    const mid: IAutoMovieVector3 = ankle(lead, swing);
    assert.ok(
      !vclose(mid, context.entry.feet[lead].ankle, AutoMovieEngineFilmTolerance.SITE),
    );
    assert.ok(
      vclose(
        AutoMovieEngineVector3.horizontal(ankle(lead, strike.time)),
        landing.point,
        AutoMovieEngineFilmTolerance.SITE,
      ),
    );
    assert.ok(vclose(ankle(lead, wait / 2), context.entry.feet[lead].ankle));
    assert.ok(vclose(ankle(lead, swing), mid, 1e-9));

    function ankle(side: AutoMovieHumanSide, t: number): IAutoMovieVector3 {
      const pose = display(read(t, [], undefined, context.entry.posture));
      return body.poseResolution.resolveMap(
        pose,
      )[AutoMovieEngineBoneIndex[`${side}Foot`]]!.worldPosition;
    }
  }
}
