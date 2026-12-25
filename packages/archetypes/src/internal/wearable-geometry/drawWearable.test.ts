import assert from "node:assert/strict";
import { test } from "vitest";

import { WEARABLE_INPUTS } from "../../executable/cases/internal/WEARABLE_INPUTS";
import { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { AutoMovieArchetypeWatch } from "../../models/props/instrument/AutoMovieArchetypeWatch";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { archetypeRange } from "../test/archetypes/archetypeRange";
import { prepareStationery } from "../test/archetypes/prepareStationery";
import { stationerySite } from "../test/archetypes/stationerySite";
import { WORN_PROP_DRAW_BANDS } from "./WORN_PROP_DRAW_BANDS";

test("uses the dial length along the strap and the crown interior for seating", () => {
  const watch = prepareStationery(AutoMovieArchetypeWatch.create({ ...WEARABLE_INPUTS.watch }, 1));
  const face = stationerySite(watch.model, "face");
  const caseLength = archetypeRange(WORN_PROP_DRAW_BANDS.watch.caseLength!).minimum;
  assert.equal(face.width, archetypeRange(WORN_PROP_DRAW_BANDS.watch.width!).minimum);
  assert.equal(face.depth, caseLength);
  assert.ok(Math.abs(archetypeExtent(watch.reader, "z", ["case"]).size - caseLength) < 1e-12);
  const hat = prepareStationery(AutoMovieArchetypeHat.create({ ...WEARABLE_INPUTS.hat }, 1));
  const seat = stationerySite(hat.model, "wear").frame.translation;
  assert.ok(
    Math.abs(seat.y - (WEARABLE_INPUTS.hat.height - WEARABLE_INPUTS.hat.thickness)) <
      1e-12,
  );
  assert.ok(Math.abs(archetypeExtent(hat.reader, "y", ["top"]).low - seat.y) < 1e-12);
});
