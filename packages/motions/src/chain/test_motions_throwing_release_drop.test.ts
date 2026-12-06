import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanHousehold,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { assertTakeClean } from "../../../../tooling/test-runner/src/support/motions/assertTakeClean";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { stockCourtBall } from "../../../../tooling/test-runner/src/support/motions/stockCourtBall";
import { motionHumanRefusal } from "../../../../tooling/test-runner/src/support/motions/motionHumanRefusal";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A performer picks up a basketball, stands still, then opens the holding hand.
 *
 * Scenarios:
 *
 * 1. The silent hold precedes the action's sole cue, `dropped`.
 * 2. The pickup grips the ball and the right-hand grip ends at that cue.
 * 3. The ball begins its only flight 0.15 s into the drop and falls.
 * 4. The take passes the motion audit at 24 Hz.
 * 5. An actor without custody cannot drop the ball.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the hold, release, flight, audit and custody refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Plays the public household drop after a pickup and reads its cue, displayed contacts and ball frame.
 * @evidence contracts/development/testing.md#independent-expectations The authored hold fixes the release second, gravity lowers the ball after release and an empty hand must refuse.
 */
export async function test_motions_throwing_release_drop(): Promise<void> {
  const actor: IAutoMovieMotionHumanPerformer = {
    subject: "a",
    body: await humanFixtureBody("m-average"),
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "elite" },
  };
  const ball: IAutoMovieMotionHumanProp = stockCourtBall();
  const stand = {
    name: "stand",
    template: AutoMovieMotionHumanEveryday.stand,
    params: { hold: 0.5 },
  } as const;
  const release = {
    name: "dropObject",
    template: AutoMovieMotionHumanHousehold.dropObject,
    params: {
      prop: "ball",
      side: "right",
      holdSeconds: PAUSE,
      openSeconds: PAUSE,
    },
    anchor: "drop",
  } as const;
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "release-drop",
      performers: [actor],
      props: [ball],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          name: "pickUp",
          template: AutoMovieMotionHumanHandling.pickUp,
          params: { prop: "ball", handle: "grip", lift: 0 },
        })
        .play(stand)
        .play(release)
        .play(stand).node,
    });
  const drop: IAutoMovieMotionHumanSegment = take
    .segments("a")
    .find((segment: IAutoMovieMotionHumanSegment) => segment.id === "drop")!;
  TestValidator.equals(
    "the drop publishes only its release cue",
    drop.motion.events.map((event) => event.name),
    ["dropped"],
  );

  const display = take.frame({ people: [{ subject: "a", contacts: true }] });
  assert.ok(display.success);
  const grips: readonly IAutoMovieMotionHumanPerformance.IPlacedContact[] =
    display.value.contacts.filter(
      ({ contact }): boolean =>
        contact.kind === "grip" &&
        contact.part === "rightHand" &&
        contact.support.kind === "prop" &&
        contact.support.subject === "ball",
    );
  const cue: number = take.time({ of: "drop", event: "dropped" });
  TestValidator.predicate(
    "the pickup grips the ball and the drop holds it until release",
    grips.some(({ start }): boolean => start < drop.entryTime) &&
      grips.some(
        ({ start, end }): boolean =>
          nclose(start, drop.entryTime, CLOCK_ERROR) &&
          nclose(end, cue, CLOCK_ERROR),
      ) &&
      grips.every(({ end }): boolean => end <= cue + CLOCK_ERROR),
  );

  const flights: readonly IAutoMovieMotionHumanPropFlight.IFlight[] =
    take.flights("ball");
  TestValidator.equals(
    "one flight starts from the drop",
    flights.map(({ source }): string => source.id),
    ["drop"],
  );
  TestValidator.predicate(
    "the flight begins at the cue after the authored hold",
    nclose(cue, drop.offset + PAUSE, CLOCK_ERROR) &&
      nclose(flights[0]!.launch, cue, CLOCK_ERROR),
  );
  const shownBall = take.prop("ball");
  TestValidator.predicate(
    "the displayed ball falls during the opening phase",
    shownBall(cue + PAUSE / 2).position.y < shownBall(cue).position.y - 0.01,
  );
  assertTakeClean("the release", take);

  TestValidator.predicate(
    "the empty hand has no ball to drop",
    motionHumanRefusal(
      (): AutoMovieMotionHumanPerformance =>
        new AutoMovieMotionHumanPerformance({
          seed: "release-empty",
          performers: [actor],
          props: [ball],
          composition: AutoMovieMotionHumanChain.subject("a").play(release).node,
        }),
      { act: "dropObject", kind: "affordance", axis: "target.prop" },
    ),
  );
}
/** The authored wait before releasing the ball, in seconds. */
const PAUSE: number = 0.15;

const CLOCK_ERROR: number = 1e-9;
