import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeStageAtlatl } from "./AutoMovieArchetypeStageAtlatl";

describe("AutoMovieArchetypeStageAtlatl", (): void => {
  test("builds each drawn atlatl at its stated length and weight under its scene id", (): void => {
    for (const seed of [0, 1, 2]) {
      const atlatl = requireArchetypeFixture(AutoMovieArchetypeStageAtlatl.create({ id: "camp/atlatl" }, seed));
      const { length, mass } = atlatl.dimensions;
      assert.ok(length !== undefined && mass !== undefined, `${seed}`);
      assert.ok(Math.abs(archetypeExtent(atlatl, "y").size - length) <= 1e-12, `${seed} length`);
      assert.ok(Math.abs(atlatl.body.mass - mass) <= 1e-12, `${seed} mass`);
      assert.equal(atlatl.id, "camp/atlatl");
    }
  });
});
