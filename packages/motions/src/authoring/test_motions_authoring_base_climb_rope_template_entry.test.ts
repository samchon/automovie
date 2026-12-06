import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRopeClimb,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanRopeRope } from "../internal/locomotion/traversal/humanRopeRope";
import { ropeFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/ropeFixture";

/**
 * A placed upright rope ascent supplies a hanging entry to the next action.
 *
 * Scenarios:
 * 1. A short ascent ends with both displayed grips on the fixed line and the feet above the floor.
 * 2. The next action inherits the hanging base on the same pose boundary.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the displayed support and the chained entry.
 * @evidence contracts/development/testing.md#behavioral-verification Places the rope template and its continuation through public Chain and Performance.
 * @evidence contracts/development/testing.md#independent-expectations Compares posed hand sockets and elevated feet to the fixture before inspecting the consumed entry base.
 */
export async function test_motions_authoring_base_climb_rope_template_entry(): Promise<void> {
  const { body, rope, line, grip, tolerance } = await ropeFixture();
  const subject: string = "climber";
  const params: IAutoMovieMotionHumanRopeClimb = {
    kind: "climb",
    rope: rope.subject,
    line: "line",
    rise: 0.04,
  };
  const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    seed: "rope-entry",
    performers: [{
      subject, body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    props: [rope],
    composition: AutoMovieMotionHumanChain.subject(subject).play({
      name: "rope", params, template: humanRopeRope,
    }).play({
      name: "continue", params: {},
      template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [{ name: "continue", length: 0.2, fixed: true, event: false }],
        });
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases, base: AutoMovieMotionHumanBase.entered(context, { phases }), parts: [],
        });
      },
    }).node,
  });
  const [, following] = take.segments(subject);
  assert.ok(following !== undefined);
  const shown: IAutoMovieResolvedBones = take.bones(subject)(following.offset);
  for (const side of ["left", "right"] as const) {
    const hand: IAutoMovieVector3 = grip(side, shown);
    assert.ok(Math.hypot(hand.x - line.x, hand.z - line.z) <= tolerance);
    assert.ok(
      shown[AutoMovieEngineBoneIndex[`${side}Toes`]]!.worldPosition.y > tolerance,
    );
  }
  assert.equal(following.context.entry.base.kind, "hanging");
}
