import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ACCESSORY_INPUTS } from "../../../executable/cases/internal/ACCESSORY_INPUTS";
import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeCleaning } from "./AutoMovieArchetypeCleaning";

test("a sponge wipes with its whole underside, is held at mid-height and yields as measured", (): void => {
  const squeeze = {
    type: "squeeze",
    area: 0.002,
    readings: [{ load: 10, depth: 0.008 }],
    greatest: 0.013,
    source: "Authored for this test.",
  } as const;
  const { publication, reader, model } = prepareStationery(
    AutoMovieArchetypeCleaning.create({ ...ACCESSORY_INPUTS.cleaning.sponge, squeeze }, 1),
  );
  const near = (actual: number, expected: number, what: string): void =>
    assert.ok(Math.abs(actual - expected) <= 1e-12, `${what}: ${actual} vs ${expected}`);
  const y = archetypeExtent(reader, "y");
  const face = stationerySite(model, "face");
  near(face.frame.translation.y, y.low, "the face underneath");
  near(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }).y, -1, "the face looks down");
  near(face.width ?? 0, archetypeExtent(reader, "x").size, "the face across the pad");
  near(face.depth ?? 0, archetypeExtent(reader, "z").size, "the face along the pad");
  const grip = stationerySite(model, "grip");
  near(grip.frame.translation.y, (y.low + y.high) / 2, "the grip at mid-height");
  near(grip.aperture ?? 0, y.size, "the grip through the thickness");
  assert.deepEqual(
    requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "yields" })),
    { sponge: squeeze },
  );
});
