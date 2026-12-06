import type { IAutoMovieMotionHumanPerformer } from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * A located production refusal leaves Performance by identity.
 *
 * Scenarios:
 *
 * 1. The neighboring stand places before the authored response.
 * 2. A refusal that already names its performer, act and occurrence reaches
 *    the constructor caller as the same object.
 */
export async function test_motions_perform_schedule_refusal_identity(): Promise<void> {
  const performer: IAutoMovieMotionHumanPerformer = {
    subject: "actor",
    body: await humanFixtureBody("m-average"),
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const payload = new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    performer: "actor",
    act: "stand",
    instance: 2,
    axis: "hold",
    value: -1,
    feasible: { kind: "range", minimum: 0, maximum: 2, unit: "s" },
    reason: "The authored hold is below zero seconds",
    fix: "Supply a hold within the admitted interval",
  });
  const lead = AutoMovieMotionHumanChain.subject("actor").play({
    name: "stand",
    anchor: "lead",
    template: AutoMovieMotionHumanEveryday.stand,
    params: { hold: 1, sway: 0 },
  });
  const accepted = new AutoMovieMotionHumanPerformance({
    seed: "schedule-refusal-identity",
    performers: [performer],
    composition: lead.node,
  });
  assert.equal(accepted.time({ of: "lead", event: "end" }), 1);

  const composition = lead.play({
    name: "stand",
    params: {},
    template: (): never => {
      throw payload;
    },
  }).node;
  assert.throws(
    () =>
      new AutoMovieMotionHumanPerformance({
        seed: "schedule-refusal-identity",
        performers: [performer],
        composition,
      }),
    (error: unknown): boolean => error === payload,
  );
}
