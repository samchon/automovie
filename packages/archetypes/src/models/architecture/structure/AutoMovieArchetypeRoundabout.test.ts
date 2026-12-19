import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { inspectArchetypeModel } from "../../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeRoundabout } from "./AutoMovieArchetypeRoundabout";

describe("AutoMovieArchetypeRoundabout.disc", (): void => {
  for (const seed of [1, 5]) {
    const roundabout = requireArchetypeFixture(AutoMovieArchetypeRoundabout.create({}, seed));
    const disc = AutoMovieArchetypeRoundabout.disc(roundabout);
    const { radius, height } = roundabout.dimensions;

    test(`spins the roundabout's own platform, its top at the roundabout's height (seed ${seed})`, (): void => {
      assert.ok(radius !== undefined && height !== undefined);
      assert.ok(Math.abs(archetypeExtent(disc, "y", ["platform"]).high - height) <= 1e-12);
      assert.ok(Math.abs(archetypeExtent(disc, "x", ["platform"]).size - 2 * radius) <= 1e-9);
      assert.ok(Math.abs(disc.affordance("platform").frame.translation.y - height) <= 1e-12);
    });

    test(`stands its four grab bars a quarter turn apart inside the rim, the first toward +Z (seed ${seed})`, (): void => {
      assert.ok(radius !== undefined);
      const bars = [0, 1, 2, 3].map((k) => disc.affordance(`bar${k}` as "bar0").frame.translation);
      for (const [k, at] of bars.entries()) {
        const turn: number = (k * Math.PI) / 2;
        const out: number = Math.hypot(at.x, at.z);
        assert.ok(out < radius, `bar${k} inside the rim`);
        assert.ok(Math.abs(at.x - out * Math.sin(turn)) <= 1e-9 && Math.abs(at.z - out * Math.cos(turn)) <= 1e-9, `bar${k} heading`);
      }
    });

    test(`keeps the shared model laws (seed ${seed})`, (): void => {
      assert.deepEqual(inspectArchetypeModel(disc), []);
    });
  }
});
