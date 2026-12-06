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

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * An action whose plan places an event outside its own duration is refused when
 * it is placed, naming the event and the action, instead of being placed with
 * an event the schedule and the readers would take as a second of another
 * action.
 *
 * A one-second still action named `eventShare` places an event named `turn`
 * at a chosen action-local second.
 *
 * Scenarios:
 *
 * 1. At 0, 0.5 and 1 second the action is placed and publishes the event.
 * 2. At 1.5, -0.25 and NaN it is refused as `parameter` on `events`, with
 *    the time as its value, located to the placed action (`actor`, the law,
 *    its first instance), and the reason names the event.
 */
export async function test_motions_perform_event_share_refusal(): Promise<void> {
  const performer: IAutoMovieMotionHumanPerformer = {
    subject: "actor",
    body: await humanFixtureBody("m-average"),
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  function play(time: number): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "event-share-refusal",
      performers: [performer],
      composition: AutoMovieMotionHumanChain.subject(performer.subject).play({
        name: "eventShare",
        anchor: "turning",
        params: {},
        template(context: IAutoMovieMotionHumanActionContext) {
          const phases = AutoMovieMotionHumanPhases.sequence(context, {
            phases: [{ name: "held", length: 1, fixed: true, event: false }],
          });
          const base = AutoMovieMotionHumanBase.entered(context, { phases });
          return AutoMovieMotionHumanAuthoring.prepare(context, {
            phases,
            base: { ...base, events: [{ name: "turn", time }] },
            parts: [],
          });
        },
      }).node,
    });
  }

  // 1. Within the action.
  for (const time of [0, 0.5, 1]) {
    const performance = play(time);
    TestValidator.predicate(
      `the event at ${time} s is placed on the film clock`,
      Math.abs(performance.end - 1) <= 1e-9 &&
        Math.abs(performance.time({ of: "turning", event: "turn" }) - time) <= 1e-9,
    );
  }

  // 2. Outside it.
  for (const time of [1.5, -0.25, Number.NaN]) {
    let refused: AutoMovieMotionHumanRefusal | undefined;
    try {
      play(time);
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      refused = error;
    }
    TestValidator.predicate(
      `an event at ${time} s is refused on events, naming it and its action`,
      refused !== undefined &&
        refused.kind === "parameter" &&
        refused.axis === "events" &&
        Object.is(refused.value, time) &&
        refused.performer === performer.subject &&
        refused.act === "eventShare" &&
        refused.instance === 1 &&
        refused.reason.includes('"turn"'),
    );
  }
}
