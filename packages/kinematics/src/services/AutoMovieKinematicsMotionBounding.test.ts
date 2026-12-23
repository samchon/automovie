import type { IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { writeRest } from "../internal/test/writeRest";
import { AutoMovieKinematicsMotionBounding } from "./AutoMovieKinematicsMotionBounding";
import { AutoMovieKinematicsMotionPlaying } from "./AutoMovieKinematicsMotionPlaying";

describe("Bounds between two seconds", (): void => {
  test("every link stays within the bound of its body", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const motion: IAutoMovieStagedMotion = acceptStaged(writeRest(declared, 4));
      const bounds = acceptStaged(AutoMovieKinematicsMotionBounding.bound({ motion, interval: { start: 1, end: 2 }, bodies: null, links: false }));
      assert.equal(bounds.length, motion.bodies.length);
      const player = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
      for (const second of [1, 1.4, 2]) player.read({ second }).bodies.forEach((body, number) => {
        const bound = bounds.find((one) => one.body === number);
        assert.ok(bound && body.type === "present");
        assert.ok(bound.speed < 1e-9);
        // The solids of each link of these rigs reach around its origin.
        for (let link = 0; link < body.frames.length; link += 7)
          assert.ok((body.frames[link + 1] ?? 0) <= bound.most.y + 1e-9 && (body.frames[link + 1] ?? 0) >= bound.least.y - 1);
      });
    }
  });

  test("links get bounds of their own when they are asked for", (): void => {
    const motion: IAutoMovieStagedMotion = acceptStaged(writeRest(EXCAVATOR_DIGS_STAGING, 4));
    const bounds = acceptStaged(AutoMovieKinematicsMotionBounding.bound({ motion, interval: { start: 0, end: 4 }, bodies: Int32Array.of(1), links: true }));
    assert.deepEqual(bounds.map((bound) => bound.link).sort((a, b) => a - b), [-1, 0, 1, 2, 3, 4]);
  });

  test("an interval outside the motion is refused", (): void => {
    const motion: IAutoMovieStagedMotion = acceptStaged(writeRest(EXCAVATOR_DIGS_STAGING, 4));
    refuseStaged(AutoMovieKinematicsMotionBounding.bound({ motion, interval: { start: 5, end: 6 }, bodies: null, links: false }));
  });
});
