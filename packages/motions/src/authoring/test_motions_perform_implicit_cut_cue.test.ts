import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * Sync and public cue reads share an action's realized end.
 *
 * Scenarios:
 *
 * 1. An independently cued replacement cuts the carrier at 0.75 s.
 *    A partner can sync to the exact cut event at 0.75 s.
 * 2. The carrier's planned 1.75 s event is unavailable to both cue readers.
 * 3. Moving the replacement to 2 s preserves the 1.75 s event.
 */
export async function test_motions_perform_implicit_cut_cue(): Promise<void> {
  const actor: IAutoMovieMotionHumanPerformer = {
    subject: "actor",
    body: await humanFixtureBody("m-average"),
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const partner: IAutoMovieMotionHumanPerformer = {
    ...actor,
    subject: "partner",
    at: { x: 2, y: 0, z: 0 },
  };
  function stage(cut: number, event: string): AutoMovieMotionHumanPerformance {
    const carrier = AutoMovieMotionHumanChain.subject("actor")
      .play<IHold>({
        name: "lead",
        anchor: "carrier",
        template: hold,
        params: {
          length: 4,
          events: [
            { name: "first", time: 0.75 },
            { name: "second", time: 1.75 },
          ],
        },
      })
      .play<IHold>({
        name: "stop",
        anchor: "replacement",
        template: hold,
        params: { length: 1 },
      })
      .sync({ of: "tape", event: "stop" });
    const response = AutoMovieMotionHumanChain.subject("partner")
      .play<IHold>({
        name: "stand",
        anchor: "response",
        template: hold,
        params: { length: 1 },
      })
      .sync({ of: "carrier", event });
    return new AutoMovieMotionHumanPerformance({
      seed: "implicit-cut-cue",
      performers: [actor, partner],
      composition: { type: "parallel", parts: [carrier.node, response.node] },
      cues: { tape: [{ name: "stop", time: cut }] },
    });
  }

  const early = stage(0.75, "first");
  assert.equal(early.segments("actor")[0]?.end, 0.75);
  assert.equal(early.time({ of: "replacement", event: "start" }), 0.75);
  assert.equal(early.time({ of: "carrier", event: "first" }), 0.75);
  assert.equal(early.time({ of: "response", event: "start" }), 0.75);
  assert.equal(early.time({ of: "tape", event: "stop" }), 0.75);
  const abandoned = (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.axis === "event";
  assert.throws(
    () => early.time({ of: "carrier", event: "second" }),
    abandoned,
  );

  const late = stage(2, "second");
  assert.equal(late.segments("actor")[0]?.end, 2);
  assert.equal(late.time({ of: "carrier", event: "second" }), 1.75);
  assert.equal(late.time({ of: "response", event: "start" }), 1.75);
  assert.throws(() => stage(0.75, "second"), abandoned);
}

interface IHold {
  readonly length: number;
  readonly events?: readonly IAutoMovieMotionEvent[];
}

function hold(
  context: IAutoMovieMotionHumanActionContext<IHold>,
): IAutoMovieMotionHumanPrepared {
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "held", length: context.params.length, fixed: true, event: false },
    ],
  });
  const base = AutoMovieMotionHumanBase.entered(context, { phases });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: { ...base, events: context.params.events ?? [] },
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "stop", window: "anytime", blend: 0 }],
    }),
    parts: [],
  });
}
