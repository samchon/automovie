import { CARE_INPUTS } from "../../../executable/cases/internal/CARE_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeToothbrush } from "./AutoMovieArchetypeToothbrush";

describe("AutoMovieArchetypeToothbrush", (): void => {
  test("ends the handle in a short head as wide as the handle, its bristle face on top", (): void => {
    for (const [seed, size] of [{}, { length: 0.14, width: 0.014, headLength: 0.02 }, { headHeight: 0.02, bristleHeight: 0.015, tuftGap: 0.002 }].entries()) {
      const brush = prepareStationery(AutoMovieArchetypeToothbrush.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeToothbrush.test.ts", line: 12, column: 39 }, ...CARE_INPUTS.toothbrush, ...size }, seed));
      const tufts = brush.model.parts.map(({ id }) => id).filter((id) => id.startsWith("tuft"));
      assert.ok(tufts.length >= 12, `${seed} tufts ${tufts.length}`);
      const head = archetypeExtent(brush.reader, "z", ["head"]);
      assert.ok(head.size < archetypeExtent(brush.reader, "z", ["handle"]).size, `${seed} a head shorter than the handle`);
      assert.ok(Math.abs(head.high - archetypeExtent(brush.reader, "z").high) <= 1e-12, `${seed} the head ends the brush`);
      assert.ok(Math.abs(archetypeExtent(brush.reader, "x", ["head"]).size - archetypeExtent(brush.reader, "x", ["handle"]).size) <= 1e-12, `${seed} as wide as the handle`);
      assert.ok(Math.abs(stationerySite(brush.model, "face").frame.translation.y - archetypeExtent(brush.reader, "y", tufts).high) <= 1e-12, `${seed} the face on the bristles' tips`);
      for (const axis of ["x", "z"] as const) {
        const plate = archetypeExtent(brush.reader, axis, ["head"]);
        const field = archetypeExtent(brush.reader, axis, tufts);
        assert.ok(field.low >= plate.low && field.high <= plate.high, `${seed} the bristles stand on the head along ${axis}`);
      }
    }
  });
});
