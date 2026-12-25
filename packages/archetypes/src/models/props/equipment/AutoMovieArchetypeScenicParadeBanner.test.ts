import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { TEXTILE_INPUTS } from "../../../executable/cases/internal/TEXTILE_INPUTS";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeSurface } from "../../../internal/test/archetypes/assertArchetypeSurface";
import { AutoMovieArchetypeScenicParadeBanner } from "./AutoMovieArchetypeScenicParadeBanner";

/** The stage's positioned-contact tolerance, metres. */
const MILLIMETRE: number = 0.001;

function close(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= MILLIMETRE,
    `${label}: ${actual} is not ${expected}`,
  );
}

test("lays its upright face on the panel's outer face", (): void => {
  for (const seed of [1, 2, 3])
    assertArchetypeSurface(
      AutoMovieArchetypeScenicParadeBanner.create({ ...TEXTILE_INPUTS.parade, width: 1.2 + seed * 0.3 }, seed),
      "face",
      "upright",
    );
});

test("grounds a pole on each panel edge, topping the panel, and grips each pole's bare length below it", (): void => {
  const publication = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeScenicParadeBanner.create({ ...TEXTILE_INPUTS.parade }),
  ));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
    tables: ["extent"], sites: [],
  }));
  const panelX = archetypeExtent(reader, "x", ["panel"]);
  const panelY = archetypeExtent(reader, "y", ["panel"]);
  close(panelX.size, TEXTILE_INPUTS.parade.width, "panel width");
  close(panelY.size, TEXTILE_INPUTS.parade.panelHeight, "panel height");
  close(archetypeExtent(reader, "z", ["panel"]).size, TEXTILE_INPUTS.parade.depth, "panel depth");
  for (const [pole, site, edge] of [
    ["leftPole", "leftGrip", panelX.low],
    ["rightPole", "rightGrip", panelX.high],
  ] as const) {
    const poleX = archetypeExtent(reader, "x", [pole]);
    const poleY = archetypeExtent(reader, "y", [pole]);
    const grip = publication.model.affordances.find(({ id }) => id === site);
    assert.ok(grip);
    close(poleX.size, TEXTILE_INPUTS.parade.poleDiameter, `${pole} diameter`);
    close((poleX.low + poleX.high) / 2, edge, `${pole} on its panel edge`);
    close(archetypeExtent(reader, "z", [pole]).high, archetypeExtent(reader, "z", ["panel"]).low, "front tangent");
    close(poleY.low, 0, `${pole} grounded`);
    close(poleY.high, TEXTILE_INPUTS.parade.poleHeight, `${pole} height`);
    close(panelY.high, poleY.high, `${pole} tops the panel`);
    close(grip.frame.translation.x, edge, `${site} x`);
    close(grip.frame.translation.z, 0, `${site} z`);
    close(grip.aperture!, poleX.size, `${site} aperture`);
    close(grip.frame.translation.y - grip.length! / 2, poleY.low, `${site} low end`);
    close(grip.frame.translation.y + grip.length! / 2, panelY.low, `${site} high end`);
  }
});
