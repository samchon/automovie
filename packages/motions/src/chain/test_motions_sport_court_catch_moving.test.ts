import type {
  IAutoMovieMotionHumanSegment,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanCourt as Court,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../../../tooling/test-runner/src/support/motions/assertTakeClean";
// Keep custody through the moving reception and its recovery.
import { ballPossessions } from "../../../../tooling/test-runner/src/support/motions/ballPossessions";
import { stockCourtPassFixture } from "../../../../tooling/test-runner/src/support/motions/fixtures/stockCourtPassFixture";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A receiver running onto a chest pass catches it on the move, and a defender
 * reacts to the release by closing out on the catch.
 *
 * On the stock m-average bodies and stock basketball, an elite passer at the
 * origin facing +Z picks the ball up and chest-passes it to a point 1.6 m
 * ahead at chest height. The receiver runs 3 m across in front of the passer,
 * facing it, and arrives at that point as the ball does, catching it in both
 * hands over the run's last stride; then stands holding it. The defender,
 * beside the receiver's arrival, starts its closeout `REACTION` seconds after
 * the release and raises a high-hand contest at the ball.
 *
 * Scenarios:
 *
 * 1. The ball's play is the passer's pickup, its launch and the receiver's
 *    catch, which captures that launch.
 * 2. The receiver's catch contacts the ball `FLIGHT` seconds after the
 *    release, while its run is still carrying it.
 * 3. The defender's closeout starts `REACTION` seconds after the release.
 * 4. The three performers pass the motion audit at 24 Hz: the hands meet the
 *    ball without cutting into it and the feet stay planted.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the custody, run-relative capture, delayed closeout and displayed contact checks.
 * @evidence contracts/development/testing.md#behavioral-verification Place the prepared pickup, delivery, running receipt and closeout in one performance and read its displayed flight and motion verdicts.
 * @evidence contracts/development/testing.md#independent-expectations The custody order follows the three authored acts, and the release-relative intervals are the independently specified flight time and defender reaction.
 */
export async function test_motions_sport_court_catch_moving(): Promise<void> {
  const { ball, cast, chestPass, catchPlaying } = await stockCourtPassFixture();
  const catchAt: IAutoMovieVector3 = { x: 0, y: 1.33, z: 1.6 };
  const passer = chestPass(2.5, catchAt, 0.5);
  const receiver = AutoMovieMotionHumanChain.subject("receiver")
    // Hold the initial stance inside the wait so the synced run blends from it.
    .play({
      name: "stand",
      anchor: "ready",
      template: stockCourtPassFixture.standWithHeldBall,
      params: { hold: 0.25 },
    })
    .play({
      name: "run",
      anchor: "cut",
      template: AutoMovieMotionHumanGait.run,
      params: { to: { x: 0, y: 0, z: 2.1 }, pace: "run", face: 180 },
    })
    .over((overlay) => overlay.play(catchPlaying))
    .sync({ of: "pass", event: "stroke", align: "arrive", offset: FLIGHT })
    .play({
      name: "stand",
      template: stockCourtPassFixture.standWithHeldBall,
      params: { hold: 0.5 },
    });
  const defender = AutoMovieMotionHumanChain.subject("defender")
    // Hold the entry stance so the release-synced closeout can blend from it.
    .play({
      name: "stand",
      anchor: "defenderReady",
      template: stockCourtPassFixture.standWithHeldBall,
      params: { hold: 0.25 },
    })
    .play({
      name: "run",
      anchor: "closeout",
      template: AutoMovieMotionHumanGait.run,
      params: { to: { x: -0.7, y: 0, z: 2.4 }, pace: "run", face: 180 },
    })
    .sync({ of: "pass", event: "stroke", align: "start", offset: REACTION })
    .play({
      name: "ballSport",
      anchor: "contest",
      template: Court.highHandContest,
      params: { at: catchAt },
    })
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 0.3 },
    });
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "court-moving",
      performers: [
        cast("passer", 0, 0, 0),
        cast("receiver", 3, 2.1, 180),
        cast("defender", -2.2, 3.4, 180),
      ],
      props: [ball],
      composition: passer.with(receiver, defender).node,
    });

  // 1.
  TestValidator.equals(
    "the pass's possession chain",
    ballPossessions(take.play("ball")),
    ["hold:passer:false", "launch:passer", "hold:receiver:true"],
  );

  // 2.
  const flight = take.flights("ball")[0]!;
  const cut: IAutoMovieMotionHumanSegment = take
    .segments("receiver")
    .find((segment) => segment.id === "cut")!;
  TestValidator.equals(
    "the capture retains its exact launch-relative film second at the cut",
    flight.capturedAt,
    flight.launch + FLIGHT,
  );
  TestValidator.predicate(
    `the catch is made on the run (${flight.capturedAt?.toFixed(3)} s, run ${cut.entryTime.toFixed(3)}-${cut.end.toFixed(3)} s)`,
    flight.capturedAt !== undefined &&
      nclose(flight.capturedAt, flight.launch + FLIGHT, 1e-9) &&
      flight.capturedAt > cut.entryTime &&
      flight.capturedAt <= cut.end,
  );

  // 3.
  const closeout: IAutoMovieMotionHumanSegment = take
    .segments("defender")
    .find((segment) => segment.id === "closeout")!;
  TestValidator.predicate(
    `the defender reacts to the release (${closeout.entryTime.toFixed(3)} s after ${flight.launch.toFixed(3)} s)`,
    nclose(closeout.entryTime, flight.launch + REACTION, 1e-9),
  );

  // 4.
  assertTakeClean("the moving catch and closeout", take);
}

/**
 * Seconds from the chest pass's release to the catch: the court pass fixture's
 * 0.4 s staging value, a 1.6 m pass at about 4 m/s.
 */
const FLIGHT: number = 0.4;

/**
 * A defender's reaction to the passer's release, seconds: a simple visual
 * reaction time of about 0.2 s (Welford 1980, Reaction Times, ch. 3).
 */
const REACTION: number = 0.2;
