import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { FISHING_INPUTS } from "../../../executable/cases/internal/FISHING_INPUTS";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeLure } from "./AutoMovieArchetypeLure";

const { mass: LURE_MASS, ...LURE_DIMS } = FISHING_INPUTS.lure;

describe("AutoMovieArchetypeLure", (): void => {
  test("lies along +Z about the origin for its length and ties the line eye at the body's +Z nose", (): void => {
    const seeds = [0, 1, 2] as const;
    const fixture = openPartFixture(
      Object.fromEntries(
        seeds.map((seed) => [
          `l${seed}`,
          AutoMovieArchetypeLure.part({
            ...LURE_DIMS,
            kg: LURE_MASS,
            length: 0.03 + seed * 0.01,
          }),
        ]),
      ),
    );
    try {
      for (const seed of seeds) {
        const id = `l${seed}`;
        const length: number = 0.03 + seed * 0.01;
        const ref = { type: "reference", target: "part-model", id } as const;
        const extent = fixture.extent(id);
        const zSize: number = extent.max.z - extent.min.z;
        assert.ok(Math.abs(zSize - length) <= 1e-12, `${seed} spans its length`);
        assert.ok(Math.abs(extent.min.z + extent.max.z) <= 1e-12, `${seed} about the origin`);
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "affordances" }),
        );
        const eye = affordances.find((a) => a.id === "eye")!;
        assert.ok(Math.abs(eye.frame.translation.z - length / 2) <= 1e-12, `${seed} half the length out`);
        assert.ok(Math.abs(eye.frame.translation.z - extent.max.z) <= 1e-12, `${seed} at the nose`);
        assert.ok(
          Math.abs(
            AutoMovieGeometryQuaternion.rotateVector(eye.frame.rotation, { x: 0, y: 1, z: 0 }).z - 1,
          ) <= 1e-12,
          `${seed} toward +Z`,
        );
      }
    } finally {
      fixture.close();
    }
  });
});
