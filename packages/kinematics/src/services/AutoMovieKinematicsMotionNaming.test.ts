import type { IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { BALL_AND_SLIDE_RIG } from "../internal/test/BALL_AND_SLIDE_RIG";
import { CLOTHED_RIG } from "../internal/test/CLOTHED_RIG";
import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { SIX_LEGGED_RIG } from "../internal/test/SIX_LEGGED_RIG";
import { TWO_LEGGED_RIG } from "../internal/test/TWO_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { carryMotion } from "../internal/test/carryMotion";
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

  test("the numbers of a joint are in the order in which its axes are stated, and every site has its own", (): void => {
    for (const rigs of [[EXCAVATOR_RIG, FOUR_LEGGED_RIG, TWO_LEGGED_RIG, GROUND_RIG], [BALL_AND_SLIDE_RIG, SIX_LEGGED_RIG, CLOTHED_RIG, BALL_AND_SLIDE_RIG]]) {
      const motion: IAutoMovieStagedMotion = carryMotion(1, rigs);
      const names = acceptStaged(AutoMovieKinematicsMotionNaming.index({ motion }));
      assert.deepEqual([...names.bodies], [["body-0", 0], ["body-1", 1], ["body-2", 2], ["body-3", 3]]);
      rigs.forEach(({ links, joints, sites, channels }, number) => {
        const { rig } = motion.bodies[number]!;
        assert.deepEqual(new Set(names.links[number]!.keys()), new Set(links.map(({ id }) => id)));
        for (const [id, link] of names.links[number]!) assert.equal(rig.links[link]!.id, id);
        assert.deepEqual([...names.sites[number]!], (sites ?? []).map(({ id }, site) => [id, site]));
        const stated = new Map<string, readonly (string | null)[]>([
          ...(joints ?? []).map(({ id, motion: freedom }) => [id, freedom.type === "axes" ? freedom.axes.map((axis) => axis.id) : ["x", "y", "twist"]] as const),
          ...(channels ?? []).map(({ id }) => [id, [null]] as const),
        ].filter(([, axes]) => axes.length > 0));
        const found = names.coordinates[number]!;
        assert.deepEqual(new Set(found.keys()), new Set(stated.keys()));
        for (const [of, axes] of stated)
          assert.deepEqual(found.get(of)!.map((one) => rig.coordinates[one]), axes.map((axis) => rig.coordinates.find((one) => one.of === of && one.axis === axis)));
      });
    }
  });

  test("indexed maps require zero motion reads after preparation and preserve edit/restore parity", (): void => {
    const base: IAutoMovieStagedMotion = acceptStaged(writeRest(PERSON_LIFTS_STAGING, 1));
    let bodyReads = 0;
    const watched: IAutoMovieStagedMotion = {
      ...base,
      get bodies() { ++bodyReads; return base.bodies; },
    };
    const names = acceptStaged(AutoMovieKinematicsMotionNaming.index({ motion: watched }));
    assert.equal(bodyReads, 1);
    for (let i = 0; i < 8; ++i) {
      assert.equal(names.bodies.get("person"), 1);
      assert.ok(names.links[1]!.get("pelvis") !== undefined);
      assert.ok(names.sites[1]!.get("palm") !== undefined);
    }
    assert.equal(bodyReads, 1);

    // Edit and restore parity.
    const edited = acceptStaged(AutoMovieKinematicsMotionNaming.index({
      motion: { ...base, bodies: [...base.bodies].reverse() },
    }));
    assert.notEqual(edited.bodies.get("ground"), names.bodies.get("ground"));
    const restored = acceptStaged(AutoMovieKinematicsMotionNaming.index({ motion: base }));
    assert.deepEqual(restored, names);
  });
});
