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

  test("honours custom water footprint/thickness and custom sign size, build, fold and colors", (): void => {
    const customFootprint = [
      { x: -0.5, z: -0.4 },
      { x: 0.5, z: -0.4 },
      { x: 0.5, z: 0.4 },
      { x: -0.5, z: 0.4 },
    ] as const;
    const signColors = { sign: "#eeaa00", warning: "#111111" } as const;
    const fixture = openPartFixture({
      puddle: AutoMovieArchetypeFloorHazardPatch.part({
        kind: "puddle",
        footprint: customFootprint,
        thickness: 0.008,
      }),
      sign: AutoMovieArchetypeFloorHazardPatch.part({
        kind: "wetFloorSign",
        width: 0.36,
        height: 0.72,
        spread: 0.48,
        panel: 0.012,
        mass: 1.8,
        build: { bar: 0.16, rise: 0.04 },
        colors: signColors,
      }),
    });
    try {
      assert.ok(Math.abs(fixture.port("puddle", "center").at[1] - 0.008) <= 1e-6);
      const puddleExtent = fixture.extent("puddle");
      assert.ok(Math.abs(puddleExtent.max.x - puddleExtent.min.x - 1.0) <= 1e-4);
      assert.ok(Math.abs(puddleExtent.max.z - puddleExtent.min.z - 0.8) <= 1e-4);

      assert.ok(Math.abs(fixture.weigh("sign").mass - 1.8) <= 1e-6);
      const signExtent = fixture.extent("sign");
      assert.ok(Math.abs(signExtent.max.x - signExtent.min.x - 0.36) <= 1e-4);
      const signScene = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "sign" },
          { type: "scene" },
        ),
      );
      const signHex = new Set(signScene.materials.map(({ baseColor }) => baseColor.hex));
      assert.ok(signHex.has(signColors.sign) && signHex.has(signColors.warning));

      const signReader = requireArchetypeFixture(
        fixture.compiler.parts.prepare("sign", {
          ports: ["signGrip"],
          controls: ["frontFold", "backFold"],
        }),
      );
      const folded = requireArchetypeFixture(signReader.pose({ frontFold: 10 }));
      assert.ok(Math.abs(folded.values["backFold"]! - 10) <= 1e-6, "backFold follows frontFold");
      assert.equal(signReader.pose({ frontFold: -1 }).success, false);
    } finally {
      fixture.close();
    }
  });
});
