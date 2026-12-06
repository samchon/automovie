import type { IAutoMovieMotionHumanBase } from "@automovie/interface";
import {
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * Pin the shared refusal path of the course and its measurement.
 *
 * Scenarios:
 * 1. A zero rung count is refused before any ladder geometry is read.
 * 2. An access direction that disagrees with the count is refused at binding.
 * 3. A ladder with a single free hand or a rope with no fixed line refuses.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the parameter and affordance refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the public course and measurement calls with typed input.
 * @evidence contracts/development/testing.md#independent-expectations Checks each refusal kind and axis from the course contract before geometry is read.
 */
export async function test_motions_authoring_base_climb_course_admission(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "course", length: 8, fixed: true, event: false }],
  });
  const route = {
    type: "ladder",
    ladder: "ladder",
    rungs: 0,
    landing: { prop: "loft", point: "edge", direction: "up" },
  } as const;
  check({ route }, "parameter", "route.rungs");
  check(
    { route: { ...route, rungs: -2 } },
    "parameter",
    "route.landing.direction",
  );
  check(
    { route: { ...route, rungs: 1 }, hands: ["left"] },
    "affordance",
    "hands",
  );
  check(
    {
      route: {
        type: "rope",
        line: { type: "site", entity: "rope", site: "line" },
        rise: 1,
      },
    },
    "affordance",
    "route.line",
  );

  function check(
    props: IAutoMovieMotionHumanBase.IMeasureClimb,
    kind: "parameter" | "affordance",
    axis: string,
  ): void {
    const measure = AutoMovieMotionHumanBase.measureClimb(context, props);
    assert.ok(!measure.success);
    assert.equal(measure.kind, kind);
    assert.equal(measure.axis, axis);
    const refuse = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanBase.climb(context, {
        ...props,
        phases,
        start: "start",
        end: "end",
      }),
    );
    assert.equal(refuse?.kind, kind);
    assert.equal(refuse?.axis, axis);
    assert.equal(refuse?.value, measure.value);
  }
}
