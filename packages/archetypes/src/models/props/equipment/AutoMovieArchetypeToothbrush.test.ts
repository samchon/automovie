import { CARE_INPUTS } from "../../../executable/cases/internal/CARE_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeToothbrush } from "./AutoMovieArchetypeToothbrush";

describe("AutoMovieArchetypeToothbrush", (): void => {
  test("ends the handle in a short head as wide as the handle, its bristle face on top", (): void => {
    for (const [seed, size] of [{}, { length: 0.14, width: 0.014, headLength: 0.02 }, { headHeight: 0.02, bristleHeight: 0.015, tuftGap: 0.002 }].entries()) {
      const brush = prepareStationery(AutoMovieArchetypeToothbrush.create({ ...CARE_INPUTS.toothbrush, ...size }, seed));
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

  test("publishes the stated squeeze on every bristle tuft and is rigid without one", (): void => {
    const squeeze = {
      type: "squeeze",
      area: 0.0001,
      readings: [
        { load: 1, depth: 0.002 },
        { load: 4, depth: 0.005 },
      ],
      greatest: 0.008,
      source: "Authored for this test.",
    } as const;
    for (const stated of [squeeze, undefined]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeToothbrush.create({ ...CARE_INPUTS.toothbrush, squeeze: stated }),
        ),
      );
      const tufts = publication.model.parts
        .map(({ id }) => id)
        .filter((id) => id.startsWith("tuft"));
      assert.deepEqual(
        requireArchetypeFixture(compiler.model.product(publication, { type: "yields" })),
        stated === undefined
          ? {}
          : Object.fromEntries(tufts.map((id) => [id, stated])),
      );
    }
  });
});
