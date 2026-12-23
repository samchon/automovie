import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePerformanceReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { checkPickupTakes } from "../../checks/checkPickupTakes";
import { checkPropGrips } from "../../checks/checkPropGrips";
import type { checkSceneTakes } from "../../checks/checkSceneTakes";
import { checkSportImpacts } from "../../checks/checkSportImpacts";
import { readPerformance } from "./readPerformance";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

/** A take compiles, poses and bakes its whole cast before it is read. */
const PLAY: number = 600_000;

/**
 * Balls and rackets taken up by the players' own hands before they are thrown
 * or swung, on every listed take with the whole cast, every preceding action
 * and every obstacle the scene stages.
 */
describe("ball and racket pickups on the published takes", () => {
  for (const take of [0, 1, 3])
    test(`ball-yard take ${take}: the thrower keeps the handball into the throw`, { timeout: PLAY }, () => {
      const played: checkSceneTakes.IPlayed = checkPickupTakes.play(compiler, "ball-yard", take);
      const { performance } = played;
      const [entry] = checkPickupTakes.clear(compiler, performance, "th");
      thrown(performance, "th", entry!, "handball", "right");
      for (const readers of [checkSportImpacts.READERS, checkPropGrips.READERS]) {
        const found: checkSceneTakes.IReader | undefined = readers.find((candidate) => candidate.scene === "ball-yard");
        assert.ok(found && found.takes.includes(take));
        found.read(played);
      }
    });

  for (const take of [0, 1, 2, 3])
    test(`tennis-rally take ${take}: the feeder keeps the ball into the feed and both keep their rackets`, { timeout: PLAY }, () => {
      const { performance } = checkPickupTakes.play(compiler, "tennis-rally", take);
      const [ball, feederRacket] = checkPickupTakes.clear(compiler, performance, "bea");
      const [receiverRacket] = checkPickupTakes.clear(compiler, performance, "ana");
      assert.ok(ball && feederRacket && receiverRacket, "the ball and both rackets are taken up");
      thrown(performance, "bea", ball, "tennis-ball", "left");
      checkPickupTakes.keep(performance, feederRacket, "bea-racket");
      const drive = checkPickupTakes.keep(performance, receiverRacket, "ana-racket");
      const forehand = readPerformance.actions(performance, "ana", false).find(({ program }) => program === "forehand");
      assert.ok(forehand && drive.released >= forehand.interval.end, "the receiver holds her racket through the forehand");
    });
});

/** Check a ball's hold from its pickup into the throw that releases it. */
function thrown(
  performance: IAutoMoviePerformanceReader,
  subject: string,
  entry: IAutoMoviePerformanceReader.IAction,
  ball: string,
  side: "left" | "right",
): void {
  const custody: checkPickupTakes.ICustody = checkPickupTakes.keep(performance, entry, ball);
  assert.equal(custody.side, side, `${ball} is taken up in the ${side} hand`);
  const throwing = readPerformance.actions(performance, subject, false).find(({ program }) => program === "ballSport");
  assert.ok(throwing, `${subject} throws`);
  assert.ok(
    throwing.interval.start < custody.released && custody.released < throwing.interval.end,
    `${subject} lets the ${ball} go during the throw`,
  );
}
