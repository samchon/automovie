import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeStylus } from "./AutoMovieArchetypeStylus";

describe("AutoMovieArchetypeStylus", (): void => {
  // Windows Central's page of the Surface Pen; TopPC's and Wacom's of the Pro Pen 2. Metres and kilograms.
  test.each([
    ["surfacePen", 0.145, 0.0095, 0.02],
    ["proPen2", 0.155, 0.015, 0.015],
  ] as const)("has its maker's sizes and keeps the author's layout: %s", (named, length, diameter, mass): void => {
    const layout = { noseLength: 0.02, buttonSetback: 0.05, buttonLength: 0.02, buttonTravel: 0.0003 };
    const { model, reader } = prepareStationery(
      AutoMovieArchetypeStylus.create({ ...AutoMovieArchetypeStylus.REFERENCE, ...layout, model: named }),
    );
    const grip = stationerySite(model, "grip");
    for (const [name, size, figure] of [
      ["length", archetypeExtent(reader, "z").size, length],
      ["diameter", archetypeExtent(reader, "x").size, diameter],
      ["mass", model.properties!.mass, mass],
      // From behind the nose to the button's front edge.
      ["grasp", grip.length!, 0.02],
      ["grasp round the barrel", grip.aperture!, diameter],
    ] as const)
      assert.ok(Math.abs(size - figure) <= 1e-12, `${name}: ${size} is not ${figure}`);
  });
});
