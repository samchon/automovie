import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";
import type { AutoMovieMotionHumanPerformance } from "@automovie/motions";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { checkPickupTakes } from "../../checks/checkPickupTakes";
import { checkPropGrips } from "../../checks/checkPropGrips";
import type { checkSceneTakes } from "../../checks/checkSceneTakes";
import { checkSportImpacts } from "../../checks/checkSportImpacts";

/** A take compiles, poses and bakes its whole cast before it is read. */
const PLAY: number = 600_000;

/**
 * Balls and rackets taken up by the players' own hands before they are thrown
 * or swung, on every listed take with the whole cast, every preceding action
 * and every obstacle the scene stages. A calibrated pickup that turns the hand
 * off its site's attitude shows as the wrist turning in the ball's frame.
 *
 * Scenarios:
 *
 * 1. Ball yard on the first, reseeded and novice takes: the thrower takes the
 *    handball up from his feet clear of his body and keeps it in the hand, at
 *    the attitude it closed at, into the throw; the throw, both catches, the
 *    kicks and every displayed grip read as the scene checks read them.
 * 2. Tennis feed, every take: the feeder takes the ball and her racket up from
 *    the bench and the receiver takes her racket up, each clear of the body;
 *    the ball stays in hand into the feed and each racket to its release.
 */
describe("ball and racket pickups on the published takes", () => {
  for (const take of [0, 1, 3])
    test(`ball-yard take ${take}: the thrower keeps the handball into the throw`, { timeout: PLAY }, () => {
      const played: checkSceneTakes.IPlayed = checkPickupTakes.play("ball-yard", take);
      const { performance } = played;
      const [entry] = checkPickupTakes.clear(performance, "th");
      thrown(performance, "th", entry!, "handball", "right");
      for (const readers of [checkSportImpacts.READERS, checkPropGrips.READERS]) {
        const found: checkSceneTakes.IReader | undefined = readers.find((candidate) => candidate.scene === "ball-yard");
        assert.ok(found && found.takes.includes(take));
        found.read(played);
      }
    });

  for (const take of [0, 1, 2, 3])
    test(`tennis-rally take ${take}: the feeder keeps the ball into the feed and both keep their rackets`, { timeout: PLAY }, () => {
      const { performance } = checkPickupTakes.play("tennis-rally", take);
      const [ball, feederRacket] = checkPickupTakes.clear(performance, "bea");
      const [receiverRacket] = checkPickupTakes.clear(performance, "ana");
      assert.ok(ball && feederRacket && receiverRacket, "the ball and both rackets are taken up");
      thrown(performance, "bea", ball, "tennis-ball", "left");
      checkPickupTakes.keep(performance, feederRacket, "bea-racket");
      const drive = checkPickupTakes.keep(performance, receiverRacket, "ana-racket");
      const forehand = performance.segments("ana").find(({ name }) => name === "forehand");
      assert.ok(forehand && drive.released >= forehand.end, "the receiver holds her racket through the forehand");
    });
});

/** Check a ball's hold from its pickup into the throw that releases it. */
function thrown(
  performance: AutoMovieMotionHumanPerformance,
  subject: string,
  entry: IAutoMovieMotionHumanSegment,
  ball: string,
  side: "left" | "right",
): void {
  const custody: checkPickupTakes.ICustody = checkPickupTakes.keep(performance, entry, ball);
  assert.equal(custody.side, side, `${ball} is taken up in the ${side} hand`);
  const throwing = performance.segments(subject).find(({ name }) => name === "ballSport");
  assert.ok(throwing, `${subject} throws`);
  assert.ok(
    throwing.offset < custody.released && custody.released < throwing.end,
    `${subject} lets the ${ball} go during the throw`,
  );
}
