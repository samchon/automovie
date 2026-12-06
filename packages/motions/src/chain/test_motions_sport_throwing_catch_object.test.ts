import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanThrowing as Throwing,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../../../tooling/test-runner/src/support/motions/assertTakeClean";
import { ballPossessions } from "../../../../tooling/test-runner/src/support/motions/ballPossessions";
import { stockCourtPassFixture } from "../../../../tooling/test-runner/src/support/motions/fixtures/stockCourtPassFixture";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Catch a staged basketball pass with both palms at its authored flight time.
 *
 * Scenarios:
 *
 * 1. The displayed ball moves to the pass target at the catch cue, 0.4 s
 *    after release. Both hands take custody of that physical launch there.
 * 2. The receiver brings the ball to rest in its grip. The take passes the
 *    displayed contact, continuity and range-of-motion checks.
 */
export async function test_motions_sport_throwing_catch_object(): Promise<void> {
  const { ball, cast, chestPass } = await stockCourtPassFixture();
  const target: IAutoMovieVector3 = { x: 0, y: 1.33, z: 1.14 };
  const intercept: number = 0.4;
  const passer = chestPass(0.25, target, 0.1);
  const receiver = AutoMovieMotionHumanChain.subject("receiver").play({
    name: "catchObject",
    template: Throwing.catchObject,
    params: { partner: "pass", ball: ball.subject, intercept },
    catching: { prop: ball.subject, hands: ["left", "right"] },
  });
  const take = new AutoMovieMotionHumanPerformance({
    seed: "court-witness",
    performers: [cast("passer", 0, 0, 0), cast("receiver", 0, 1.57, 180)],
    props: [ball],
    composition: passer.with(receiver).node,
  });

  const flight = take.flights(ball.subject)[0]!;
  const receipt = take.segments("receiver")[0]!;
  const contact = receipt.motion.events.find(({ name }) => name === "contact")!;
  const held = receipt.motion.events.find(({ name }) => name === "held")!;
  const at: number = flight.launch + intercept;
  TestValidator.equals(
    "contact is decisive",
    receipt.motion.decisive,
    "contact",
  );
  TestValidator.predicate(
    "the physical launch is captured at the authored second",
    flight.published.sphere !== undefined &&
      flight.source.id === "pass" &&
      flight.capturedAt !== undefined &&
      nclose(flight.capturedAt, at, 1e-9) &&
      nclose(receipt.offset + contact.time, at, 1e-9),
  );
  const shown = take.prop(ball.subject);
  const sphere = ball.shapes?.[0];
  if (sphere?.kind !== "sphere") throw new Error("The stock ball needs a sphere");
  const centreAt = (time: number): IAutoMovieVector3 => {
    const frame = shown(time);
    return AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        sphere.transform.position,
      ),
    );
  };
  const incoming: IAutoMovieVector3 = centreAt(at - 1 / 48);
  const received: IAutoMovieVector3 = centreAt(at);
  TestValidator.predicate(
    "the displayed sphere centre arrives from the front",
    incoming.z < target.z && vclose(received, target, 0.005),
  );

  const play = take.play(ball.subject);
  TestValidator.equals(
    "the same ball passes between performers",
    ballPossessions(play),
    ["hold:passer:false", "launch:passer", "hold:receiver:true"],
  );
  const caught = play.events.find(
    (event) => event.kind === "hold" && event.caught,
  );
  TestValidator.predicate(
    "custody lasts from contact through held",
    caught?.kind === "hold" &&
      nclose(caught.start, at, 1e-9) &&
      caught.end >= receipt.offset + held.time,
  );
  TestValidator.equals(
    "the two receiving palms share custody",
    receipt.motion.holds
      .filter(
        ({ caught }): boolean => caught?.launch === flight.published,
      )
      .map(({ side }) => side),
    ["left", "right"],
  );
  assertTakeClean("the two-palm catch and held ball", take);
}
