import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeCigarette } from "./AutoMovieArchetypeCigarette";

describe("AutoMovieArchetypeCigarette", (): void => {
  test("puts the mouth at the filter's end and the flame at the paper's, facing out along Z", (): void => {
    for (const seed of [0, 1, 2]) {
      const cigarette = requireArchetypeFixture(AutoMovieArchetypeCigarette.create({}, seed));
      const filter = archetypeExtent(cigarette, "z", ["filter"]);
      const paper = archetypeExtent(cigarette, "z", ["paper"]);
      assert.ok(Math.abs(filter.low) <= 1e-12 && Math.abs(paper.low - filter.high) <= 1e-12, `${seed} paper after filter`);
      const mouth = cigarette.affordance("mouth");
      const flame = cigarette.affordance("flame");
      assert.ok(Math.abs(mouth.frame.translation.z - filter.low) <= 1e-12, `${seed} mouth`);
      assert.ok(Math.abs(flame.frame.translation.z - paper.high) <= 1e-12, `${seed} flame`);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(mouth.frame.rotation, { x: 0, y: 1, z: 0 }).z + 1) <= 1e-12, `${seed} mouth faces -Z`);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(flame.frame.rotation, { x: 0, y: 1, z: 0 }).z - 1) <= 1e-12, `${seed} flame faces +Z`);
    }
  });

  test("pinches the paper just past the filter, across its diameter", (): void => {
    const cigarette = requireArchetypeFixture(AutoMovieArchetypeCigarette.create({ filter: 0.025 }, 4));
    const grip = cigarette.affordance("grip");
    const paper = archetypeExtent(cigarette, "z", ["paper"]);
    assert.ok(grip.frame.translation.z > paper.low && grip.frame.translation.z < (paper.low + paper.high) / 2, `${grip.frame.translation.z} on the paper's near half`);
    assert.ok(Math.abs((grip.aperture ?? 0) - archetypeExtent(cigarette, "x").size) <= 1e-12, "across the diameter");
  });
});
