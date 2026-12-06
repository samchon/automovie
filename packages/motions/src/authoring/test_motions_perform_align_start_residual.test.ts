import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformer,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import {
  HUMAN_SCHEDULE_CUT_TOLERANCE,
} from "../internal/performance-schedule/HUMAN_SCHEDULE_CUT_TOLERANCE";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * An action synced by its own named instant uses a plan at the accepted start.
 *
 * Scenarios:
 *
 * 1. Align a contracting timing law and an oscillating law with a real root.
 * 2. Refuse a discontinuous timing law whose sign change encloses no root.
 * 3. Preserve the feasible timing range when the event needs an earlier start.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names alignment of an action's named event and distinguishes contracting and oscillating timing laws, a discontinuity without a root, and a start required before the film.
 * @evidence contracts/development/testing.md#behavioral-verification Builds a performance with an action whose lead depends on film time. Reads its scheduled start and the named event of the final plan, and checks the located cut refusal for a discontinuous or too-early cue.
 * @evidence contracts/development/testing.md#independent-expectations With a 2 s cue the contracting and oscillating timing functions both give a 1.5 s launch and a 0.5 s lead. The discontinuous timing jumps from a 0.25 s lead to a 0.75 s lead at 1.5 s, so every resulting event lies outside the permitted target tolerance.
 */
export async function test_motions_perform_align_start_residual(): Promise<void> {
  const performer: IAutoMovieMotionHumanPerformer = {
    subject: "actor",
    body: await humanFixtureBody("m-average"),
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  function play(
    lead: (start: number) => number,
    target: number = 2,
  ): AutoMovieMotionHumanPerformance {
    const action = AutoMovieMotionHumanChain.subject(performer.subject)
      .play({
        name: "measureLead",
        anchor: "measured",
        params: {},
        template(context: IAutoMovieMotionHumanActionContext) {
          const delay: number = lead(context.offset);
          const phases = AutoMovieMotionHumanPhases.sequence(context, {
            phases: [{ name: "held", length: delay + 0.25, fixed: true, event: false }],
          });
          const base = AutoMovieMotionHumanBase.entered(context, { phases });
          return AutoMovieMotionHumanAuthoring.prepare(context, {
            phases,
            base: { ...base, events: [{ name: "arrive", time: delay }] },
            parts: [],
          });
        },
      })
      .sync({ of: "bell", event: "beat", align: "arrive" });
    return new AutoMovieMotionHumanPerformance({
      seed: "align-start-residual",
      performers: [performer],
      cues: { bell: [{ name: "beat", time: target }] },
      composition: action.node,
    });
  }

  function verify(label: string, lead: (start: number) => number): void {
    const performance = play(lead);
    const placed = performance.segments(performer.subject)[0]!;
    TestValidator.predicate(
      label,
      nclose(placed.entryTime, 1.5, HUMAN_SCHEDULE_CUT_TOLERANCE) &&
        nclose(
          performance.time({ of: "measured", event: "arrive" }),
          2,
          HUMAN_SCHEDULE_CUT_TOLERANCE,
        ),
    );
  }
  verify("contracting alignment", (start) => 0.5 + 0.25 * (start - 1.5));
  verify("continuous oscillation", (start) => Math.max(0, start - 1));

  function refused(
    lead: (start: number) => number,
    target?: number,
  ): AutoMovieMotionHumanRefusal {
    try {
      play(lead, target);
    } catch (error) {
      if (
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "cut" &&
        error.axis === "sync"
      )
        return error;
      throw error;
    }
    throw new Error("The cue should have been refused");
  }
  TestValidator.equals(
    "a discontinuity with opposite signs has no matching event",
    refused((start) => (start < 1.5 ? 0.25 : 0.75)).feasible,
    null,
  );
  TestValidator.equals(
    "a root before the film keeps the timing range",
    refused(() => 0.75, 0.5).feasible,
    { kind: "range", minimum: 0.75, maximum: null, unit: "s" },
  );
}
