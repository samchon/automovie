import { CARE_INPUTS } from "../../../executable/cases/internal/CARE_INPUTS";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeLipstick } from "./AutoMovieArchetypeLipstick";

describe("AutoMovieArchetypeLipstick", (): void => {
  test("runs the bullet out of the case's far end, applied by its tip along +Z", (): void => {
    for (const [seed, size] of [{}, { exposure: 0.008 }, { exposure: 0.02, tipDiameter: 0.009, width: 0.018, caseLength: 0.09, baseLength: 0.03 }].entries()) {
      const lipstick = prepareStationery(AutoMovieArchetypeLipstick.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeLipstick.test.ts", line: 13, column: 42 }, ...CARE_INPUTS.lipstick, ...size }, seed));
      const casing = archetypeExtent(lipstick.reader, "z", ["case"]);
      const bullet = archetypeExtent(lipstick.reader, "z", ["bullet"]);
      assert.ok(Math.abs(bullet.low - casing.high) <= 1e-12 && bullet.size < casing.size, `${seed} bullet out of the case's end`);
      assert.ok(archetypeExtent(lipstick.reader, "x", ["bullet"]).size < archetypeExtent(lipstick.reader, "x", ["case"]).size, `${seed} slimmer than its case`);
      const face = stationerySite(lipstick.model, "face");
      assert.ok(Math.abs(face.frame.translation.z - bullet.high) <= 1e-12, `${seed} at the tip`);
      assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }).z - 1) <= 1e-12, `${seed} along +Z`);
    }
  });

  test("pinches the case over its whole length", (): void => {
    const lipstick = prepareStationery(AutoMovieArchetypeLipstick.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeLipstick.test.ts", line: 25, column: 40 }, ...CARE_INPUTS.lipstick }, 7));
    const casing = archetypeExtent(lipstick.reader, "z", ["case"]);
    const grip = stationerySite(lipstick.model, "grip");
    assert.ok(Math.abs(grip.frame.translation.z - (casing.low + casing.high) / 2) <= 1e-12, "at the case's middle");
    assert.ok(Math.abs((grip.length ?? 0) - casing.size) <= 1e-12, "the whole case");
    assert.ok(Math.abs((grip.aperture ?? 0) - archetypeExtent(lipstick.reader, "x", ["case"]).size) <= 1e-12, "across the case");
  });
});
