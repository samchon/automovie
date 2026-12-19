import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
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
      requireArchetypeFixture(AutoMovieArchetypeScenicParadeBanner.create({}, seed)),
      "face",
      "upright",
    );
});

test("grounds a pole on each panel edge, topping the panel, and grips each pole's bare length below it", (): void => {
  const model = requireArchetypeFixture(
    AutoMovieArchetypeScenicParadeBanner.create({
      width: 1.8,
      panelHeight: 0.5,
      depth: 0.012,
      poleHeight: 1.4,
      poleDiameter: 0.034,
    }),
  );
  const panelX = archetypeExtent(model, "x", ["panel"]);
  const panelY = archetypeExtent(model, "y", ["panel"]);
  close(panelX.size, 1.8, "panel width");
  close(panelY.size, 0.5, "panel height");
  close(archetypeExtent(model, "z", ["panel"]).size, 0.012, "panel depth");
  for (const [pole, site, edge] of [
    ["leftPole", "leftGrip", panelX.low],
    ["rightPole", "rightGrip", panelX.high],
  ] as const) {
    const poleX = archetypeExtent(model, "x", [pole]);
    const poleY = archetypeExtent(model, "y", [pole]);
    const grip = model.affordance(site);
    assert.equal(grip.kind, "handle");
    close(poleX.size, 0.034, `${pole} diameter`);
    close((poleX.low + poleX.high) / 2, edge, `${pole} on its panel edge`);
    close(poleY.low, 0, `${pole} grounded`);
    close(poleY.high, 1.4, `${pole} height`);
    close(panelY.high, poleY.high, `${pole} tops the panel`);
    close(grip.frame.translation.x, edge, `${site} x`);
    close(grip.frame.translation.z, 0, `${site} z`);
    close(grip.aperture!, poleX.size, `${site} aperture`);
    close(grip.frame.translation.y - grip.length! / 2, poleY.low, `${site} low end`);
    close(grip.frame.translation.y + grip.length! / 2, panelY.low, `${site} high end`);
  }
});
