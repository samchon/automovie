import { FISHING_INPUTS } from "../../../executable/cases/internal/FISHING_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeLure } from "./AutoMovieArchetypeLure";

describe("AutoMovieArchetypeLure", (): void => {
  test("lies along +Z about the origin for its length and ties the line eye at the body's +Z nose", (): void => {
    for (const seed of [0, 1, 2]) {
      const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeLure.create({
        ...FISHING_INPUTS.lure, length: 0.03 + seed * 0.01,
      }, seed)));
      const lure = publication.model;
      const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
        tables: ["extent", "direction"], sites: ["eye"],
      }));
      const z = archetypeExtent(reader, "z");
      const length: number = lure.dimensions.length ?? Number.NaN;
      assert.ok(Math.abs(z.size - length) <= 1e-12, `${seed} spans its length`);
      assert.ok(Math.abs(z.low + z.high) <= 1e-12, `${seed} about the origin`);
      const eye = lure.affordances.find(({ id }) => id === "eye")!;
      assert.ok(Math.abs(eye.frame.translation.z - length / 2) <= 1e-12, `${seed} half the length out`);
      assert.ok(Math.abs(eye.frame.translation.z - z.high) <= 1e-12, `${seed} at the nose`);
      assert.ok(Math.abs(requireArchetypeFixture(reader.read({ type: "direction", state: {}, from: { site: "eye", axis: "y" } })).unit.z - 1) <= 1e-12, `${seed} toward +Z`);
    }
  });
});
