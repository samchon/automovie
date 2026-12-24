import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeStylus } from "./AutoMovieArchetypeStylus";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const FILE = "src/models/props/instrument/AutoMovieArchetypeStylus.test.ts";

describe("AutoMovieArchetypeStylus", (): void => {
  test("keeps the author's layout while a seed draws one read pen whole", (): void => {
    const { noseLength, buttonSetback, buttonLength } = AutoMovieArchetypeStylus.REFERENCE;
    const lengths = new Set<number>();
    for (let seed = 0; seed < 10; ++seed) {
      const { model, reader } = prepareStationery(
        AutoMovieArchetypeStylus.create({ location: { file: FILE, line: 17, column: 9 }, ...AutoMovieArchetypeStylus.REFERENCE }, seed),
      );
      const size = archetypeExtent(reader, "z").size;
      const across = archetypeExtent(reader, "x").size;
      const mass = Object.values(model.masses).reduce((total, part) => total + part, 0);
      assert.ok(
        Object.values(AutoMovieArchetypeStylus.MODELS).some(
          ({ figures }) =>
            Math.abs(figures.length - size) <= 1e-9 &&
            Math.abs(figures.diameter - across) <= 1e-9 &&
            Math.abs(figures.mass - mass) <= 1e-9,
        ),
        `${seed}: ${size} m, ${across} m and ${mass} kg are no read pen's`,
      );
      const grip = stationerySite(model, "grip");
      assert.ok(Math.abs((grip.length ?? 0) - (buttonSetback - buttonLength / 2 - noseLength)) <= 1e-12, `${seed} grasp`);
      assert.ok(Math.abs((grip.aperture ?? 0) - across) <= 1e-12, `${seed} round the barrel`);
      lengths.add(Math.round(1000 * size));
    }
    assert.equal(lengths.size, 2);
  });

  test("names every missing layout measure at once", (): void => {
    for (const field of Object.keys(AutoMovieArchetypeStylus.REFERENCE)) {
      const built = compiler.model.compile(
        AutoMovieArchetypeStylus.create({ location: { file: FILE, line: 36, column: 9 }, ...AutoMovieArchetypeStylus.REFERENCE, [field]: undefined }, 1),
      );
      const faults = requireDrawnFaults(built, field);
      assert.ok(faults.some(({ segments }) => segments.includes(field)), field);
    }
  });
});
