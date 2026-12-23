import type { IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { writeRest } from "../internal/test/writeRest";
import { AutoMovieKinematicsMotionNaming } from "./AutoMovieKinematicsMotionNaming";

describe("Names of a motion", (): void => {
  test("every name leads to its number, and an unknown one to nothing", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const motion: IAutoMovieStagedMotion = acceptStaged(writeRest(declared, 1));
      const names = acceptStaged(AutoMovieKinematicsMotionNaming.index({ motion }));
      motion.bodies.forEach((body, number) => {
        assert.equal(names.bodies.get(body.id), number);
        body.rig.links.forEach((link, index) => assert.equal(names.links[number]?.get(link.id), index));
        assert.equal([...(names.coordinates[number]?.values() ?? [])].flat().length, body.rig.coordinates.length);
      });
      assert.equal(names.bodies.get("nobody"), undefined);
    }
  });
});
