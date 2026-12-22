import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeStylus } from "./AutoMovieArchetypeStylus";

const FILE = "src/models/props/instrument/AutoMovieArchetypeStylus.test.ts";

describe("AutoMovieArchetypeStylus", (): void => {
  test("keeps the author's layout while a seed draws the size", (): void => {
    const { noseLength, buttonSetback, buttonLength } = AutoMovieArchetypeStylus.REFERENCE;
    const lengths = new Set<number>();
    for (let seed = 0; seed < 10; ++seed) {
      const { model, reader } = prepareStationery(
        AutoMovieArchetypeStylus.create({ location: { file: FILE, line: 17, column: 9 }, ...AutoMovieArchetypeStylus.REFERENCE }, seed),
      );
      const { length, diameter } = AutoMovieArchetypeStylus.BANDS;
      const size = archetypeExtent(reader, "z").size;
      const across = archetypeExtent(reader, "x").size;
      assert.ok(length.minimum <= size && size <= length.maximum, `${seed} length ${size}`);
      assert.ok(diameter.minimum <= across && across <= diameter.maximum, `${seed} diameter ${across}`);
      const grip = stationerySite(model, "grip");
      assert.ok(Math.abs((grip.length ?? 0) - (buttonSetback - buttonLength / 2 - noseLength)) <= 1e-12, `${seed} grasp`);
      assert.ok(Math.abs((grip.aperture ?? 0) - across) <= 1e-12, `${seed} round the barrel`);
      lengths.add(size);
    }
    assert.ok(lengths.size > 1);
  });

  test("names every missing layout measure at once", (): void => {
    for (const field of Object.keys(AutoMovieArchetypeStylus.REFERENCE)) {
      const built = compiler.model.compile(
        AutoMovieArchetypeStylus.create({ location: { file: FILE, line: 36, column: 9 }, ...AutoMovieArchetypeStylus.REFERENCE, [field]: undefined }, 1),
      );
      assert.ok(!built.success, field);
      assert.ok(built.errors.some(({ segments }) => segments.includes(field)), field);
    }
  });
});
