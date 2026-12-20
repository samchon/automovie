import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ACCESSORY_INPUTS } from "../../../executable/cases/internal/ACCESSORY_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeCigarette } from "./AutoMovieArchetypeCigarette";

const LOCATION = {
  file: "src/models/props/equipment/AutoMovieArchetypeCigarette.test.ts",
  line: 11,
  column: 1,
} as const;

describe("AutoMovieArchetypeCigarette", (): void => {
  test("puts the mouth at the filter's end and the flame at the paper's, facing out along Z", (): void => {
    for (const [length, filter] of [
      [0.07, 0.02],
      [0.084, 0.025],
      [0.1, 0.027],
    ] as const) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeCigarette.create({
            location: LOCATION,
            ...ACCESSORY_INPUTS.smoking.cigarette,
            length,
            filter,
          }),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const filterExtent = archetypeExtent(reader, "z", ["filter"]);
      const paperExtent = archetypeExtent(reader, "z", ["paper"]);
      assert.ok(
        Math.abs(filterExtent.low) <= 1e-12 &&
          Math.abs(paperExtent.low - filterExtent.high) <= 1e-12,
        `${length} paper after filter`,
      );
      const mouth = publication.model.affordances.find(
        ({ id }) => id === "mouth",
      );
      const flame = publication.model.affordances.find(
        ({ id }) => id === "flame",
      );
      assert.ok(mouth !== undefined && flame !== undefined);
      assert.ok(
        Math.abs(mouth.frame.translation.z - filterExtent.low) <= 1e-12,
        `${length} mouth`,
      );
      assert.ok(
        Math.abs(flame.frame.translation.z - paperExtent.high) <= 1e-12,
        `${length} flame`,
      );
      assert.ok(
        Math.abs(
          AutoMovieGeometryQuaternion.rotateVector(mouth.frame.rotation, {
            x: 0,
            y: 1,
            z: 0,
          }).z + 1,
        ) <= 1e-12,
        `${length} mouth faces -Z`,
      );
      assert.ok(
        Math.abs(
          AutoMovieGeometryQuaternion.rotateVector(flame.frame.rotation, {
            x: 0,
            y: 1,
            z: 0,
          }).z - 1,
        ) <= 1e-12,
        `${length} flame faces +Z`,
      );
    }
  });

  test("pinches the paper just past the filter, across its diameter", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeCigarette.create({
          location: LOCATION,
          ...ACCESSORY_INPUTS.smoking.cigarette,
          filter: 0.025,
        }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const grip = publication.model.affordances.find(({ id }) => id === "grip");
    assert.ok(grip !== undefined);
    const paper = archetypeExtent(reader, "z", ["paper"]);
    assert.ok(
      grip.frame.translation.z > paper.low &&
        grip.frame.translation.z < (paper.low + paper.high) / 2,
      `${grip.frame.translation.z} on the paper's near half`,
    );
    assert.ok(
      Math.abs((grip.aperture ?? 0) - archetypeExtent(reader, "x").size) <=
        1e-12,
      "across the diameter",
    );
  });
});
