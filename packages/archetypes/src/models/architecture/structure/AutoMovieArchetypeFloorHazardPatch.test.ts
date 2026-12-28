import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeFloorHazardPatch } from "./AutoMovieArchetypeFloorHazardPatch";

const REFERENCE = AutoMovieArchetypeFloorHazardPatch.REFERENCE;

describe("AutoMovieArchetypeFloorHazardPatch", (): void => {
  test("gives water its outline and a sign its carrying bar and fold controls", (): void => {
    readPart(
      AutoMovieArchetypeFloorHazardPatch.part({
        kind: "puddle",
        footprint: REFERENCE.puddle.footprint,
        thickness: REFERENCE.puddle.thickness,
      }),
      (water) => {
        assert.deepEqual(water.sites(), ["center", "perimeter"]);
      },
    );
    readPart(
      AutoMovieArchetypeFloorHazardPatch.part({
        kind: "wetFloorSign",
        ...REFERENCE.wetFloorSign,
      }),
      (sign) => {
        assert.deepEqual(sign.sites(), ["signGrip"]);
        sign.port("signGrip", { frontFold: 10 });
      },
    );
  });

  test("refuses non-positive water thickness", (): void => {
    refusePart(
      AutoMovieArchetypeFloorHazardPatch.part({
        kind: "puddle",
        footprint: REFERENCE.puddle.footprint,
        thickness: 0,
      }),
      /positive|thickness/i,
    );
  });

  test("applies the stated water look to the water part", (): void => {
    const look = { color: "#123456", opacity: 0.4, roughness: 0.2 } as const;
    for (const kind of ["puddle", "wetFloorPatch"] as const) {
      const fixture = openPartFixture({
        water: AutoMovieArchetypeFloorHazardPatch.part({
          kind,
          footprint: REFERENCE[kind].footprint,
          thickness: REFERENCE[kind].thickness,
          look,
        }),
      });
      try {
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(
            { type: "reference", target: "part-model", id: "water" },
            { type: "scene" },
          ),
        );
        const match = scene.materials.find(
          ({ baseColor, opacity, roughness }) =>
            baseColor.hex === look.color &&
            Math.abs(opacity - look.opacity) <= 1e-6 &&
            Math.abs(roughness - look.roughness) <= 1e-6,
        );
        assert.ok(match !== undefined, `${kind} water material look`);
      } finally {
        fixture.close();
      }
    }
  });
});
