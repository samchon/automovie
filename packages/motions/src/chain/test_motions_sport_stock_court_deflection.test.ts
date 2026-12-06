import type { IAutoMovieVector3 } from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanCourt as Court,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { stockCourtPassFixture } from "../../../../tooling/test-runner/src/support/motions/fixtures/stockCourtPassFixture";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A staged catch follows the displayed defender and its reflected flight.
 *
 * Scenarios:
 *
 * 1. A reflection that still reaches the receiver is caught at the named
 *    interception in either declaration order.
 * 2. The raised left hand after the slide deflects a later, higher pass away from
 *    the receiver. Both declaration orders show the same path and reject the
 *    attempted catch because the reflected pass is out of reach. The catch
 *    reads the prepared flight of each placed observer.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios distinguish a reachable rebound from a high-hand deflection and require declaration-order parity for both.
 * @evidence contracts/development/testing.md#behavioral-verification Read the placed performances' flight, collider contacts and sampled props, then pass each observer's context to the public catch template to check its refusal.
 * @evidence contracts/development/testing.md#independent-expectations The authored intercept determines the catch time. The displayed defender must rebound both passes and the high pass must meet its raised left hand after the slide while missing the receiver.
 */
export async function test_motions_sport_stock_court_deflection(): Promise<void> {
  const { ball, cast, chestPass, receive, catchPlaying } =
    await stockCourtPassFixture();
  const catchParams = catchPlaying.params;
  const pass = chestPass(0.25, { x: 0, y: 1.33, z: 1.14 }, 0.1);
  const blocker = AutoMovieMotionHumanChain.subject("defender")
    .play({
      name: "walk",
      anchor: "slide",
      template: AutoMovieMotionHumanGait.walk,
      params: {
        to: { x: 0.25, y: 0, z: 1.02 },
        pace: "fast",
        facing: { type: "yaw", yaw: 180 },
        manner: { pace: 1.36 },
      },
    })
    .play({
      name: "ballSport",
      anchor: "contest",
      template: Court.highHandContest,
      params: {
        at: { x: 0, y: 1.85, z: 0.2 },
        manner: { pace: 1.2 },
      },
    })
    .play({
      name: "stand",
      anchor: "recover",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 0.5 },
    });
  const observing = AutoMovieMotionHumanChain.subject("receiver").play({
    name: "stand",
    anchor: "target",
    template: AutoMovieMotionHumanEveryday.stand,
    params: { hold: 3 },
  });
  const crowded = [
    cast("passer", 0, 0, 0),
    cast("receiver", 0, 1.57, 180),
    cast("defender", 0.75, 1.02, 180),
  ];
  function contestedTake(
    delivery: typeof pass,
    receiver: typeof observing,
    receiverFirst: boolean,
  ): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "court-witness",
      performers: crowded,
      props: [ball],
      composition: delivery.with(
        ...(receiverFirst ? [receiver, blocker] : [blocker, receiver]),
      ).node,
    });
  }

  const reflected = [false, true].map((receiverFirst) =>
    contestedTake(pass, receive, receiverFirst),
  );
  const reflectionSamples: IAutoMovieVector3[][] = [];
  for (const take of reflected) {
    const flight = take.flights("ball")[0]!;
    const prop = take.prop("ball");
    const arrival: number = flight.launch + catchParams.intercept;
    TestValidator.predicate(
      "the staged catch takes the reachable reflection at the named time",
      flight.contact?.struck.kind === "person" &&
        flight.contact.struck.subject === "defender" &&
        flight.contact.outcome === "bounce" &&
        flight.end < arrival &&
        flight.capturedAt !== undefined &&
        nclose(flight.capturedAt, arrival, 1e-10),
    );
    reflectionSamples.push(
      [0.3, 0.4].map((after) => prop(flight.launch + after).position),
    );
  }
  TestValidator.predicate(
    "the reflected catch sees the same ball in either declaration order",
    reflectionSamples[0]!.every((position, index) =>
      vclose(position, reflectionSamples[1]![index]!, 1e-10),
    ),
  );

  // Give the defender time to raise a hand after the slide and send the ball
  // through that hand's height. The low pass above meets the arm on the way in.
  const highPass = chestPass(0.8, { x: 0, y: 1.62, z: 1.14 }, 0.1);
  const blocked = contestedTake(highPass, observing, false);
  const reordered = contestedTake(highPass, observing, true);
  const strike = blocked.flights("ball")[0]!;
  const secondStrike = reordered.flights("ball")[0]!;
  const struck = strike.contact?.struck;
  const defender = blocked.segments("defender");
  TestValidator.predicate(
    "the raised left hand deflects the pass after the slide " +
      JSON.stringify({
        struck,
        outcome: strike.contact?.outcome,
        launch: strike.launch,
        contact: strike.end,
        segments: defender.map(({ name, entryTime, end, offset }) =>
          ({ name, entryTime, end, offset }),
        ),
      }),
    struck?.kind === "person" &&
      struck.subject === "defender" &&
      /^left(Hand|Thumb|Index|Middle|Ring|Little)/.test(struck.bone) &&
      strike.contact?.outcome === "bounce" &&
      strike.end > blocked.segments("defender")[0]!.end &&
      strike.end < strike.launch + catchParams.intercept,
  );
  TestValidator.predicate(
    "declaration order preserves the actual release and deflection",
    nclose(secondStrike.launch, strike.launch, 1e-10) &&
      nclose(secondStrike.end, strike.end, 1e-10) &&
      struck?.kind === "person" &&
      secondStrike.contact?.struck.kind === "person" &&
      secondStrike.contact.struck.subject === struck.subject &&
      secondStrike.contact.struck.bone === struck.bone,
  );
  const blockedBall = blocked.prop("ball");
  const reorderedBall = reordered.prop("ball");
  for (const seconds of [0.1, 0.2, 0.3])
    TestValidator.predicate(
      "the sampled deflected route keeps its film position in either declaration order",
      vclose(
        blockedBall(strike.launch + seconds).position,
        reorderedBall(strike.launch + seconds).position,
        1e-10,
      ),
    );
  for (const take of [blocked, reordered]) {
    const context = take
      .segments("receiver")
      .find((item) => item.id === "target")!.context;
    const source = context.action(catchParams.partner);
    const flight = take.flights("ball")[0]!;
    TestValidator.predicate(
      "the settled action and the displayed flight retain the same launch",
      source.motion.launches.some((launch) => launch === flight.published),
    );
    assert.throws(
      () => Court.stageCatch({ ...context, params: catchParams }),
      (error) =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "reach" &&
        error.axis === "partner" &&
        error.value === catchParams.partner &&
        error.reason.includes("beyond the arms"),
    );
  }
}
