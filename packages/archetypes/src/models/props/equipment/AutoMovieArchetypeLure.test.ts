import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeLure } from "./AutoMovieArchetypeLure";

describe("AutoMovieArchetypeLure", (): void => {
  test("lies along +Z about the origin for its length and ties the line eye at the body's +Z nose", (): void => {
    for (const seed of [0, 1, 2]) {
      const lure = requireArchetypeFixture(AutoMovieArchetypeLure.create({}, seed));
      const z = archetypeExtent(lure, "z");
      const length: number = lure.dimensions.length ?? Number.NaN;
      assert.ok(Math.abs(z.size - length) <= 1e-12, `${seed} spans its length`);
      assert.ok(Math.abs(z.low + z.high) <= 1e-12, `${seed} about the origin`);
      const eye = lure.affordance("eye");
      assert.ok(Math.abs(eye.frame.translation.z - length / 2) <= 1e-12, `${seed} half the length out`);
      assert.ok(Math.abs(eye.frame.translation.z - z.high) <= 1e-12, `${seed} at the nose`);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(eye.frame.rotation, { x: 0, y: 1, z: 0 }).z - 1) <= 1e-12, `${seed} toward +Z`);
    }
  });
});
