import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanTouch,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * Two partners of a meeting who set out at different seconds meet when the
 * later one arrives: the performance places each partner's earlier actions
 * before the meeting is planned, so the contact waits for the slower arrival
 * instead of falling before the later partner has even started.
 *
 * Two average men stand 0.6 m apart facing each other. The first stands 0.3 s
 * and the second 2 s, then each bumps fists with the other (`highFive` with
 * `kind: "fist"`), the first declared first, so it is planned first.
 *
 * Scenarios:
 *
 * 1. The take plays: neither fist bump is refused.
 * 2. Both fist bumps share one `meet` second (to 1 ns).
 * 3. That second lies after the second performer's fist bump starts, by more than
 *    0.1 s, the time a fist takes to come up to the contact.
 */
export async function test_motions_perform_meeting_later_arrival(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const a = AutoMovieMotionHumanChain.subject("a")
    .play({ name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: { hold: 0.3 } })
    .play({ name: "highFive", template: AutoMovieMotionHumanTouch.highFive, params: { partner: "b", kind: "fist" } });
  const b = AutoMovieMotionHumanChain.subject("b")
    .play({ name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: { hold: 2 } })
    .play({ name: "highFive", template: AutoMovieMotionHumanTouch.highFive, params: { partner: "a", kind: "fist" } });

  // 1. It plays.
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "meeting-later-arrival",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
        {
          subject: "b",
          body,
          at: { x: 0, y: 0, z: 0.6 },
          yaw: 180,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [],
      composition: a.with(b).node,
    });
  TestValidator.predicate("the take plays", performance.end > 2);

  function bump(subject: string): { start: number; meet: number } {
    const segment: IAutoMovieMotionHumanSegment | undefined = performance
      .segments(subject)
      .find(
        (s: IAutoMovieMotionHumanSegment): boolean => s.name === "highFive",
      );
    if (segment === undefined) throw new Error(`no fist bump for ${subject}`);
    const meet: IAutoMovieMotionEvent | undefined = segment.motion.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === "meet",
    );
    if (meet === undefined) throw new Error(`no meet for ${subject}`);
    return {
      start: segment.entryTime,
      meet: segment.offset + meet.time,
    };
  }
  const first = bump("a");
  const second = bump("b");

  // 2. One shared contact second.
  TestValidator.predicate(
    "both fists meet at one second",
    Math.abs(first.meet - second.meet) <= 1e-9,
  );

  // 3. The contact waits for the later partner.
  TestValidator.predicate(
    "the contact falls after the later partner sets out",
    second.meet > second.start + 0.1,
  );
}
