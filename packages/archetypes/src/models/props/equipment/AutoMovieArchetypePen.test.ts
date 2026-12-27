import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { STATIONERY_INPUTS } from "../../../executable/cases/internal/STATIONERY_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypePen } from "./AutoMovieArchetypePen";

// The BIC Cristal without its cap.
test("lies on Y zero, writes at the barrel's +Z end and is pinched across its front half", (): void => {
  const pen = prepareStationery(AutoMovieArchetypePen.create({ ...STATIONERY_INPUTS.pen, length: 0.1445 }, 0));
  const near = (actual: number, expected: number, label: string): void =>
    assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);
  const z = archetypeExtent(pen.reader, "z");
  near(z.size, 0.1445, "length");
  near(archetypeExtent(pen.reader, "y").low, 0, "on Y zero");
  const face = stationerySite(pen.model, "face").frame;
  near(face.translation.z, z.high, "at the tip");
  near(AutoMovieGeometryQuaternion.rotateVector(face.rotation, { x: 0, y: 1, z: 0 }).z, 1, "toward +Z");
  const grip = stationerySite(pen.model, "grip");
  assert.ok(grip.frame.translation.z < z.high && grip.frame.translation.z > (z.low + z.high) / 2, "behind the tip on the front half");
  near(grip.aperture!, archetypeExtent(pen.reader, "x").size, "across the barrel");
});
