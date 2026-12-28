import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ACCESSORY_INPUTS } from "../../../executable/cases/internal/ACCESSORY_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeCigarette } from "./AutoMovieArchetypeCigarette";

const { mass: CIGARETTE_MASS, ...CIGARETTE_DIMS } = ACCESSORY_INPUTS.smoking.cigarette;

describe("AutoMovieArchetypeCigarette", (): void => {
  test("puts the mouth at the filter's end and the flame at the paper's, facing out along Z", (): void => {
    const cases = [
      [0.07, 0.02],
      [0.084, 0.025],
      [0.1, 0.027],
    ] as const;
    const fixture = openPartFixture(
      Object.fromEntries(
        cases.map(([length, filter], i) => [
          `c${i}`,
          AutoMovieArchetypeCigarette.part({
            ...CIGARETTE_DIMS,
            kg: CIGARETTE_MASS,
            length,
            filter,
          }),
        ]),
      ),
    );
    try {
      cases.forEach(([length], i) => {
        const ref = { type: "reference", target: "part-model", id: `c${i}` } as const;
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
        );
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "affordances" }),
        );
        const partsOf = (name: string): string[] =>
          scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
        const filterExtent = archetypeExtent(reader, "z", partsOf("filter"));
        const paperExtent = archetypeExtent(reader, "z", partsOf("paper"));
        assert.ok(
          Math.abs(filterExtent.low) <= 1e-12 &&
            Math.abs(paperExtent.low - filterExtent.high) <= 1e-12,
          `${length} paper after filter`,
        );
        const mouth = affordances.find(({ id }) => id === "mouth");
        const flame = affordances.find(({ id }) => id === "flame");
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
      });
    } finally {
      fixture.close();
    }
  });

  test("pinches the paper just past the filter, across its diameter", (): void => {
    const fixture = openPartFixture({
      cig: AutoMovieArchetypeCigarette.part({
        ...CIGARETTE_DIMS,
        kg: CIGARETTE_MASS,
        filter: 0.025,
      }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "cig" } as const;
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const paperParts = scene.parts
        .map(({ id }) => id)
        .filter((id) => id === "paper" || id.startsWith("paper:"));
      const grip = affordances.find(({ id }) => id === "grip");
      assert.ok(grip !== undefined);
      const paper = archetypeExtent(reader, "z", paperParts);
      assert.ok(
        grip.frame.translation.z > paper.low &&
          grip.frame.translation.z < (paper.low + paper.high) / 2,
        `${grip.frame.translation.z} on the paper's near half`,
      );
      assert.ok(grip.surface?.type === "line");
      assert.ok(
        Math.abs(2 * grip.surface.radius - archetypeExtent(reader, "x").size) <=
          1e-12,
        "across the diameter",
      );
    } finally {
      fixture.close();
    }
  });
});
