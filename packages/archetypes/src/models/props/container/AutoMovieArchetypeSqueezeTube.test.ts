import { CARE_INPUTS } from "../../../executable/cases/internal/CARE_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeSqueezeTube } from "./AutoMovieArchetypeSqueezeTube";

describe("AutoMovieArchetypeSqueezeTube", (): void => {
  test("caps the Alltub diameter's body with a 15 mm cap that twists off two turns", (): void => {
    for (const [model, width] of [
      ["alltub19", 0.019],
      ["alltub40", 0.04],
    ] satisfies ["alltub19" | "alltub40", number][]) {
      const tube = prepareStationery(AutoMovieArchetypeSqueezeTube.create({ location: { file: "src/models/props/container/AutoMovieArchetypeSqueezeTube.test.ts", line: 15, column: 38 }, ...CARE_INPUTS.tube, model }, 2));
      assert.ok(Math.abs(archetypeExtent(tube.reader, "x", ["body"]).size - width) <= 1e-12);
      const body = archetypeExtent(tube.reader, "z", ["body"]);
      const cap = archetypeExtent(tube.reader, "z", ["cap"]);
      assert.ok(Math.abs(cap.low - body.high) <= 1e-12 && Math.abs(cap.size - 0.015) <= 1e-12);
      const knob = stationerySite(tube.model, "cap");
      assert.ok(Math.abs(knob.frame.translation.z - (cap.low + cap.high) / 2) <= 1e-12);
      assert.equal(knob.travel, 720);
      assert.ok(Math.abs(stationerySite(tube.model, "face").frame.translation.z - cap.high) <= 1e-12, "dispenses at the cap's end");
    }
  });

  test("squeezes the body in a power grip over its whole length", (): void => {
    const tube = prepareStationery(AutoMovieArchetypeSqueezeTube.create({ location: { file: "src/models/props/container/AutoMovieArchetypeSqueezeTube.test.ts", line: 28, column: 36 }, ...CARE_INPUTS.tube, model: "alltub25" }, 0));
    const body = archetypeExtent(tube.reader, "z", ["body"]);
    const grip = stationerySite(tube.model, "grip");
    assert.ok(Math.abs((grip.length ?? 0) - body.size) <= 1e-12);
    assert.ok(Math.abs(grip.frame.translation.z - body.size / 2) <= 1e-12);
    assert.equal(grip.aperture, 0.025);
  });

  test("builds an author's own tube, whose barrel gives only where it was measured", (): void => {
    const squeeze = {
      type: "squeeze", area: 0.0003, readings: [{ load: 8, depth: 0.006 }], greatest: 0.014,
      source: "Authored for this test.",
    } as const;
    for (const given of [undefined, squeeze]) {
      const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeSqueezeTube.create({
        location: { file: "src/models/props/container/AutoMovieArchetypeSqueezeTube.test.ts", line: 47, column: 79 },
        ...CARE_INPUTS.tube, model: "specimen", length: 0.21, width: 0.045, capDiameter: 0.03, squeeze: given,
      })));
      const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
      assert.ok(Math.abs(archetypeExtent(reader, "z").size - 0.21) <= 1e-12, "length");
      assert.ok(Math.abs(archetypeExtent(reader, "x", ["body"]).size - 0.045) <= 1e-12, "width");
      assert.deepEqual(
        requireArchetypeFixture(compiler.model.product(publication, { type: "yields" })),
        given === undefined ? {} : { body: given },
      );
    }
  });
});
