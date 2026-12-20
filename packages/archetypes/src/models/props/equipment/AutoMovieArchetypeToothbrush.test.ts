import { CARE_INPUTS } from "../../../executable/cases/internal/CARE_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeToothbrush } from "./AutoMovieArchetypeToothbrush";

describe("AutoMovieArchetypeToothbrush", (): void => {
  test("ends the handle in a short head as wide as the handle, its bristle face on top", (): void => {
    for (const seed of [0, 1, 2]) {
      const brush = prepareStationery(AutoMovieArchetypeToothbrush.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeToothbrush.test.ts", line: 12, column: 39 }, ...CARE_INPUTS.toothbrush }, seed));
      const head = archetypeExtent(brush.reader, "z", ["head"]);
      assert.ok(head.size < archetypeExtent(brush.reader, "z", ["handle"]).size, `${seed} a head shorter than the handle`);
      assert.ok(Math.abs(head.high - archetypeExtent(brush.reader, "z").high) <= 1e-12, `${seed} the head ends the brush`);
      assert.ok(Math.abs(archetypeExtent(brush.reader, "x", ["head"]).size - archetypeExtent(brush.reader, "x", ["handle"]).size) <= 1e-12, `${seed} as wide as the handle`);
      assert.ok(Math.abs(stationerySite(brush.model, "face").frame.translation.y - archetypeExtent(brush.reader, "y", ["head"]).high) <= 1e-12, `${seed} the face on top`);
    }
  });
});
