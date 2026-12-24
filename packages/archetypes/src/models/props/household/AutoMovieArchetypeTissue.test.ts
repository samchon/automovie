import { CARE_INPUTS } from "../../../executable/cases/internal/CARE_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeTissue } from "./AutoMovieArchetypeTissue";

describe("AutoMovieArchetypeTissue", (): void => {
  test("lays a sheet flat with its face over the whole upper side and a pinch through its middle", (): void => {
    for (const seed of [0, 1, 2]) {
      const tissue = prepareStationery(AutoMovieArchetypeTissue.create({ location: { file: "src/models/props/household/AutoMovieArchetypeTissue.test.ts", line: 12, column: 40 }, ...CARE_INPUTS.tissue }, seed));
      const y = archetypeExtent(tissue.reader, "y");
      assert.ok(Math.abs(y.low) <= 1e-12);
      const face = stationerySite(tissue.model, "face");
      assert.ok(Math.abs(face.frame.translation.y - y.high) <= 1e-12);
      assert.ok(Math.abs((face.width ?? 0) - archetypeExtent(tissue.reader, "x").size) <= 1e-12);
      assert.ok(Math.abs((face.depth ?? 0) - archetypeExtent(tissue.reader, "z").size) <= 1e-12);
      const grip = stationerySite(tissue.model, "grip");
      assert.ok(Math.abs(grip.frame.translation.y - y.size / 2) <= 1e-12);
      assert.ok(Math.abs((grip.aperture ?? 0) - y.size) <= 1e-12);
    }
  });

  test("takes every stated sheet size and weight", (): void => {
    for (const [length, width, thickness, mass] of [
      [0.198, 0.203, 0.0001, 0.0012],
      [0.21, 0.213, 0.0005, 0.0016],
      [0.4, 0.38, 0.001, 0.006],
    ] as const) {
      const tissue = prepareStationery(AutoMovieArchetypeTissue.create({ location: { file: "src/models/props/household/AutoMovieArchetypeTissue.test.ts", line: 32, column: 40 }, length, width, thickness, mass }));
      for (const [axis, size] of [["x", width], ["y", thickness], ["z", length]] as const)
        assert.ok(Math.abs(archetypeExtent(tissue.reader, axis).size - size) <= 1e-12, `${axis} ${size}`);
      assert.equal(tissue.model.properties?.mass, mass);
    }
  });
});
