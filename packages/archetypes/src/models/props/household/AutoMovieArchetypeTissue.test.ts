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

  test("keeps a read sheet size: 198 to 210 mm by 203 to 213 mm", (): void => {
    for (let seed: number = 0; seed < 10; seed++) {
      const tissue = prepareStationery(AutoMovieArchetypeTissue.create({ location: { file: "src/models/props/household/AutoMovieArchetypeTissue.test.ts", line: 27, column: 40 }, ...CARE_INPUTS.tissue }, seed));
      const width: number = archetypeExtent(tissue.reader, "x").size;
      const length: number = archetypeExtent(tissue.reader, "z").size;
      assert.ok(width >= 0.203 - 1e-12 && width <= 0.213 + 1e-12, `width ${width}`);
      assert.ok(length >= 0.198 - 1e-12 && length <= 0.21 + 1e-12, `length ${length}`);
    }
  });
});
