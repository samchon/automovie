import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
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

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Performance placement slows a template to meet its required span.
 *
 * Scenarios:
 *
 * 1. A proportional span needs a single slowdown to 1.5.
 * 2. An affine span reaches its one-second minimum at scale 2.
 * 3. A fixed insufficient span exhausts its retries and reports factor 8.
 * 4. Nonqualifying refusals retain their facts and get located on the action.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the first slowdown, secant refinement, depleted retry budget, unrelated errors, and qualifying duration refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the tempo planner with a staged context and synthetic typed laws that record each scale and return a plan or a located refusal. It separately calls the factor reader with valid and malformed refusal records.
 * @evidence contracts/development/testing.md#independent-expectations For span equal to scale, a minimum of 1.5 s requires scale 1.5. The affine span 0.2 + 0.4·scale reaches 1 at scale 2, following probes at 1 and 5/3. A flat 0.5 s span doubles scales 2, 4 and 8 and then reports factor 8 relative to the first scale.
 */
export async function test_motions_perform_tempo(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const place = (
    template: (
      context: IAutoMovieMotionHumanActionContext,
    ) => IAutoMovieMotionHumanPrepared,
  ) =>
    new AutoMovieMotionHumanPerformance({
      seed: "pace",
      performers: [
        {
          subject: "actor",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("actor").play({
        name: "pace",
        template,
        params: {},
      }).node,
    });
  function paced(span: (scale: number) => number, minimum: number) {
    return place((context) => {
      const scale = context.tempo ?? 1;
      if (span(scale) < minimum - 1e-12) throw refusal(span(scale), minimum);
      const phases = AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "still", length: scale, fixed: true }],
      });
      return AutoMovieMotionHumanAuthoring.prepare(context, {
        phases,
        base: AutoMovieMotionHumanBase.entered(context, { phases }),
        parts: [],
      });
    });
  }
  TestValidator.predicate(
    "proportional slowdown",
    nclose(paced((scale) => scale, 1.5).end, 1.5, 1e-12),
  );
  TestValidator.predicate(
    "affine slowdown",
    nclose(paced((scale) => 0.2 + 0.4 * scale, 1).end, 2, 1e-12),
  );
  const stuck = caught(() => paced(() => 0.5, 1));
  TestValidator.equals(
    "exhausted slowdown",
    [stuck.axis, stuck.value, stuck.feasible],
    ["duration", 8, null],
  );
  for (const error of [
    refusal(1, 1),
    refusal(1.5, 1),
    refusal(0, 1),
    refusal(0.5, 1, "m"),
    new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "hold",
      value: -1,
      reason: "negative",
      fix: "positive",
    }),
  ]) {
    let calls = 0;
    const actual = caught(() =>
      place(() => {
        ++calls;
        throw error;
      }),
    );
    TestValidator.equals(
      "refusal retained and located",
      [
        calls,
        actual.performer,
        actual.act,
        actual.kind,
        actual.axis,
        actual.value,
        actual.feasible,
      ],
      [1, "actor", "pace", error.kind, error.axis, error.value, error.feasible],
    );
  }
}

function caught(run: () => unknown): AutoMovieMotionHumanRefusal {
  try {
    run();
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  throw new Error("Expected a located performance refusal");
}

/** A speed refusal that had `had` seconds and needs `needs`. */
function refusal(
  had: number,
  needs: number,
  unit: string = "s",
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "duration",
    value: had,
    feasible: { kind: "range", minimum: needs, maximum: null, unit },
    reason: "too fast",
    fix: "slower",
  });
}
