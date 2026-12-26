import { CARE_INPUTS } from "../../../executable/cases/internal/CARE_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeToothbrush } from "./AutoMovieArchetypeToothbrush";

describe("AutoMovieArchetypeToothbrush", (): void => {
  test("ends the handle in a short head as wide as the handle, its bristle face on top", (): void => {
    const { reader, model } = prepareStationery(
      AutoMovieArchetypeToothbrush.create({
        ...CARE_INPUTS.toothbrush,
        headHeight: 0.02,
        bristleHeight: 0.015,
        tuftGap: 0.002,
      }),
    );
    const tufts = model.parts
      .map(({ id }) => id)
      .filter((id) => id.startsWith("tuft"));
    assert.ok(tufts.length >= 12, `tufts ${tufts.length}`);
    const head = archetypeExtent(reader, "z", ["head"]);
    assert.ok(head.size < archetypeExtent(reader, "z", ["handle"]).size);
    assert.ok(Math.abs(head.high - archetypeExtent(reader, "z").high) <= 1e-12);
    assert.ok(
      Math.abs(
        archetypeExtent(reader, "x", ["head"]).size -
          archetypeExtent(reader, "x", ["handle"]).size,
      ) <= 1e-12,
    );
    assert.ok(
      Math.abs(
        stationerySite(model, "face").frame.translation.y -
          archetypeExtent(reader, "y", tufts).high,
      ) <= 1e-12,
      "the face lies on the bristles' tips",
    );
    for (const axis of ["x", "z"] as const) {
      const plate = archetypeExtent(reader, axis, ["head"]);
      const field = archetypeExtent(reader, axis, tufts);
      assert.ok(
        field.low >= plate.low && field.high <= plate.high,
        `the bristles stand on the head along ${axis}`,
      );
    }
  });
});
