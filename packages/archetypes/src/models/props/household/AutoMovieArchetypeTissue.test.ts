import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeTissue } from "./AutoMovieArchetypeTissue";

test("a tissue lies flat with its face over the whole upper side and a pinch through its middle", (): void => {
  const { model, reader } = prepareStationery(
    AutoMovieArchetypeTissue.create({ length: 0.198, width: 0.203, thickness: 0.0001, mass: 0.0012 }),
  );
  const face = stationerySite(model, "face");
  const grip = stationerySite(model, "grip");
  for (const [actual, expected, what] of [
    [archetypeExtent(reader, "y").low, 0, "the sheet on the table"],
    [face.frame.translation.y, 0.0001, "the face on top"],
    [face.width ?? 0, 0.203, "the face across the sheet"],
    [face.depth ?? 0, 0.198, "the face along the sheet"],
    [grip.frame.translation.y, 0.00005, "the pinch in the middle"],
    [grip.aperture ?? 0, 0.0001, "the pinch through the sheet"],
  ] as const)
    assert.ok(Math.abs(actual - expected) <= 1e-12, `${what}: ${actual} vs ${expected}`);
});
