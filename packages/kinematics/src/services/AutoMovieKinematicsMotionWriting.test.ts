import type {
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { writeRest } from "../internal/test/writeRest";
import { AutoMovieKinematicsMotionWriting } from "./AutoMovieKinematicsMotionWriting";
import { AutoMovieKinematicsPhaseCut } from "./AutoMovieKinematicsPhaseCut";

describe("The written motion", (): void => {
  test("every body is placed over its whole time, a holder before what it holds", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const motion: IAutoMovieStagedMotion = acceptStaged(writeRest(declared, 4));
      assert.deepEqual(motion.interval, { start: 0, end: 4 });
      motion.bodies.forEach((body) => {
        assert.equal(body.placements[0]?.interval.start, 0);
        assert.equal(body.placements.at(-1)?.interval.end, 4);
        body.placements.slice(1).forEach((placement, index) => assert.equal(placement.interval.start, body.placements[index]?.interval.end));
      });
      for (const order of motion.orders)
        for (const [index, body] of motion.bodies.entries())
          for (const placement of body.placements)
            if (placement.type === "held" && placement.interval.start < order.interval.end && placement.interval.end > order.interval.start)
              assert.ok(order.bodies.indexOf(placement.body) < order.bodies.indexOf(index));
    }
  });

  test("a motion that ends earlier covers its time and does not know what comes behind", (): void => {
    const [whole, part] = [acceptStaged(writeRest(PERSON_LIFTS_STAGING, 4)), acceptStaged(writeRest(PERSON_LIFTS_STAGING, 4, 0, 2))];
    assert.deepEqual(part.interval, { start: 0, end: 2 });
    part.bodies.forEach((body) => assert.equal(body.placements.at(-1)?.interval.end, 2));
    const secondOf = (motion: IAutoMovieStagedMotion): number | null | undefined =>
      motion.instants.find((one) => one.statement.path.at(-1) === "last")?.second;
    assert.equal(secondOf(whole), 4);
    assert.equal(secondOf(part), null);
  });

  test("equal motions have equal digests, and a millimetre changes one", (): void => {
    const digest = (shift: number): string => acceptStaged(writeRest(EXCAVATOR_DIGS_STAGING, 4, shift)).digest;
    assert.equal(digest(0), digest(0));
    assert.notEqual(digest(0), digest(0.001));
  });

  test("a body without curves for a part of its time is refused", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(EXCAVATOR_DIGS_STAGING));
    const seconds = Float64Array.from(staging.moments, (moment, index) => (index === 0 ? 0 : moment.second ?? 6));
    const schedule: IAutoMovieResolvedSchedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
    refuseStaged(AutoMovieKinematicsMotionWriting.write({ staging, schedule, pieces: [], masses: [], loose: [], events: [] }));
  });
});
