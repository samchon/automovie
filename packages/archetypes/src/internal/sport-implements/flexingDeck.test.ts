import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeSki } from "../../models/sport/equipment/AutoMovieArchetypeSki";
import { AutoMovieArchetypeSnowboard } from "../../models/sport/equipment/AutoMovieArchetypeSnowboard";
import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

const BOARD = { mass: 3, hip: 0.29, tip: 0.17, thickness: 0.012, rise: 0.046 } as const;
const SKI = { size: "specimen", length: 1.7, thickness: 0.02 } as const;

describe("flexingDeck", () => {
  test("a deck without a stated way is stiff", () => {
    for (const { bends, rig } of [AutoMovieArchetypeSnowboard.create(BOARD), AutoMovieArchetypeSki.create(SKI)]) {
      assert.equal(bends, undefined);
      assert.ok(!rig!.channels!.some(({ id }) => id === "flex"));
    }
  });

  test("the ends turn up on both sides of the rider and nothing turns between the bindings", () => {
    for (const [declaration, middle, half] of [
      [AutoMovieArchetypeSnowboard.create({ ...BOARD, flex: 0.08 }), 0, 0.33],
      [AutoMovieArchetypeSki.create({ ...SKI, flex: 0.08 }), AutoMovieArchetypeSki.REFERENCE.stance,
        AutoMovieArchetypeSki.REFERENCE.soleLength / 2 + AutoMovieArchetypeSki.REFERENCE.bindingLength],
    ] as const) {
      const { model } = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(declaration));
      const hinges = model.affordances.filter(({ id }) => id.startsWith("flexBend"));
      assert.ok(hinges.some(({ frame }) => frame.translation.z < middle - half));
      assert.ok(hinges.some(({ frame }) => frame.translation.z > middle + half));
      for (const { frame, travel } of hinges)
        if (Math.abs(frame.translation.z - middle) < half - 0.01) assert.ok(travel! < 1e-9);
      assert.ok(Math.max(...hinges.map(({ travel }) => travel!)) > 1);
    }
  });
});
