import { CARE_INPUTS } from "../../../executable/cases/internal/CARE_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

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
});
