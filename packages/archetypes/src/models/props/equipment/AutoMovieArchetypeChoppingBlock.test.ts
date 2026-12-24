import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeChoppingBlock } from "./AutoMovieArchetypeChoppingBlock";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const LOCATION = {
  file: "src/models/props/equipment/AutoMovieArchetypeChoppingBlock.test.ts",
  line: 10,
  column: 1,
} as const;

describe("AutoMovieArchetypeChoppingBlock", (): void => {
  test("stands a round on the floor with its top surface covering the cut face", (): void => {
    for (const [radius, height, mass] of [
      [0.18, 0.45, 25],
      [0.22, 0.55, 38],
      [0.25, 0.65, 50],
    ] as const) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeChoppingBlock.create({
            location: LOCATION,
            radius,
            height,
            mass,
          }),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const y = archetypeExtent(reader, "y");
      const x = archetypeExtent(reader, "x");
      assert.ok(Math.abs(y.low) <= 1e-12, `${radius} on the floor`);
      assert.ok(
        Math.abs(archetypeExtent(reader, "z").size - x.size) <= 1e-12,
        `${radius} round`,
      );
      const top = publication.model.affordances.find(({ id }) => id === "top");
      assert.ok(top !== undefined);
      assert.ok(
        Math.abs(top.frame.translation.y - y.high) <= 1e-12,
        `${radius} the top at the cut face`,
      );
      assert.ok(
        Math.abs((top.width ?? 0) - x.size) <= 1e-12,
        `${radius} across the whole face`,
      );
    }
  });

  test("keeps a positive radius and reports a non-positive one", (): void => {
    const inside: number = 0.21;
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeChoppingBlock.create({
          location: LOCATION,
          radius: inside,
          height: 0.5,
          mass: 30,
        }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    assert.ok(Math.abs(archetypeExtent(reader, "x").size - 2 * inside) <= 1e-12);
    const faulty = compiler.model.compile(
      AutoMovieArchetypeChoppingBlock.create({
        location: LOCATION,
        radius: 0,
        height: 0.5,
        mass: 30,
      }),
    );
    const faults = requireDrawnFaults(faulty);
    assert.ok(
      faults.some(({ segments }) => segments.includes("radius")),
    );
  });
});
