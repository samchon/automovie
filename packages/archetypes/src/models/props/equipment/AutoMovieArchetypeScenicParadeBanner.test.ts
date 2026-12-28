import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TEXTILE_INPUTS } from "../../../executable/cases/internal/TEXTILE_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeScenicParadeBanner } from "./AutoMovieArchetypeScenicParadeBanner";

/** The stage's positioned-contact tolerance, metres. */
const MILLIMETRE: number = 0.001;
const { mass: PARADE_MASS, ...PARADE_DIMS } = TEXTILE_INPUTS.parade;

function close(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= MILLIMETRE,
    `${label}: ${actual} is not ${expected}`,
  );
}

test("lays its upright face on the panel's outer face", (): void => {
  const seeds = [1, 2, 3] as const;
  const fixture = openPartFixture(
    Object.fromEntries(
      seeds.map((seed) => [
        `b${seed}`,
        AutoMovieArchetypeScenicParadeBanner.part({
          ...PARADE_DIMS,
          kg: PARADE_MASS,
          width: 1.2 + seed * 0.3,
        }),
      ]),
    ),
  );
  try {
    for (const seed of seeds) {
      const ref = { type: "reference", target: "part-model", id: `b${seed}` } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const panelParts = scene.parts
        .map(({ id }) => id)
        .filter((id) => id === "panel" || id.startsWith("panel:"));
      const face = affordances.find((a) => a.id === "face");
      assert.ok(face !== undefined && face.surface?.type === "patch");
      const out = AutoMovieGeometryQuaternion.rotateVector(
        face.frame.rotation,
        AutoMovieGeometryVector3.create(0, 1, 0),
      );
      const reading = AutoMovieGeometryQuaternion.rotateVector(
        face.frame.rotation,
        AutoMovieGeometryVector3.create(0, 0, -1),
      );
      close(out.z, 1, `seed ${seed} out +Z`);
      close(reading.y, 1, `seed ${seed} upright`);
      close(face.frame.translation.z, archetypeExtent(reader, "z", panelParts).high, `seed ${seed} on panel front`);
    }
  } finally {
    fixture.close();
  }
});

test("grounds a pole on each panel edge, topping the panel, and grips each pole's bare length below it", (): void => {
  const fixture = openPartFixture({
    banner: AutoMovieArchetypeScenicParadeBanner.part({ ...PARADE_DIMS, kg: PARADE_MASS }),
  });
  try {
    const ref = { type: "reference", target: "part-model", id: "banner" } as const;
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(ref, { type: "scene" }),
    );
    const affordances = requireArchetypeFixture(
      fixture.compiler.model.product(ref, { type: "affordances" }),
    );
    const reader = requireArchetypeFixture(
      fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
    );
    const partsOf = (name: string): string[] =>
      scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
    const panelX = archetypeExtent(reader, "x", partsOf("panel"));
    const panelY = archetypeExtent(reader, "y", partsOf("panel"));
    close(panelX.size, TEXTILE_INPUTS.parade.width, "panel width");
    close(panelY.size, TEXTILE_INPUTS.parade.panelHeight, "panel height");
    close(archetypeExtent(reader, "z", partsOf("panel")).size, TEXTILE_INPUTS.parade.depth, "panel depth");
    for (const [pole, site, edge] of [
      ["leftPole", "leftGrip", panelX.low],
      ["rightPole", "rightGrip", panelX.high],
    ] as const) {
      const poleParts = partsOf(pole);
      const poleX = archetypeExtent(reader, "x", poleParts);
      const poleY = archetypeExtent(reader, "y", poleParts);
      const grip = affordances.find(({ id }) => id === site);
      assert.ok(grip !== undefined && grip.surface?.type === "line");
      const gripLen: number = Math.abs(grip.surface.points[1]!.x - grip.surface.points[0]!.x);
      close(poleX.size, TEXTILE_INPUTS.parade.poleDiameter, `${pole} diameter`);
      close((poleX.low + poleX.high) / 2, edge, `${pole} on its panel edge`);
      close(archetypeExtent(reader, "z", poleParts).high, archetypeExtent(reader, "z", partsOf("panel")).low, "front tangent");
      close(poleY.low, 0, `${pole} grounded`);
      close(poleY.high, TEXTILE_INPUTS.parade.poleHeight, `${pole} height`);
      close(panelY.high, poleY.high, `${pole} tops the panel`);
      close(grip.frame.translation.x, edge, `${site} x`);
      close(grip.frame.translation.z, 0, `${site} z`);
      close(2 * grip.surface.radius, poleX.size, `${site} aperture`);
      close(grip.frame.translation.y - gripLen / 2, poleY.low, `${site} low end`);
      close(grip.frame.translation.y + gripLen / 2, panelY.low, `${site} high end`);
    }
  } finally {
    fixture.close();
  }
});
