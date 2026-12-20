import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { STATIONERY_INPUTS } from "../../../executable/cases/internal/STATIONERY_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeBook } from "./AutoMovieArchetypeBook";

describe("AutoMovieArchetypeBook", (): void => {
  test("closes the covers and one leaf into the drawn thickness, the leaf between them", (): void => {
    for (const seed of [0, 1, 2]) {
      const book = prepareStationery(AutoMovieArchetypeBook.create({ location: { file: "src/models/props/household/AutoMovieArchetypeBook.test.ts", line: 12, column: 38 },  ...STATIONERY_INPUTS.book, thickness: 0.02 + seed * 0.002 }, seed));
      const y = archetypeExtent(book.reader, "y");
      const back = archetypeExtent(book.reader, "y", ["back"]);
      const leaf = archetypeExtent(book.reader, "y", ["leaf"]);
      const front = archetypeExtent(book.reader, "y", ["front"]);
      assert.ok(Math.abs(y.low) <= 1e-12);
      assert.ok(Math.abs(leaf.low - back.high) <= 1e-12 && Math.abs(front.low - leaf.high) <= 1e-12, "stacked without gap or overlap");
      assert.ok(Math.abs(front.high - y.high) <= 1e-12);
      assert.ok(Math.abs(stationerySite(book.model, "face").frame.translation.y - y.high) <= 1e-12);
    }
  });

  test("hinges the front cover and the leaf on the -X spine, held there and turned from the +X edge", (): void => {
    const book = prepareStationery(AutoMovieArchetypeBook.create({ location: { file: "src/models/props/household/AutoMovieArchetypeBook.test.ts", line: 25, column: 36 },  ...STATIONERY_INPUTS.book, width: 0.13, length: 0.2, thickness: 0.02 }, 1));
    const x = archetypeExtent(book.reader, "x");
    assert.ok(Math.abs(stationerySite(book.model, "hinge").frame.translation.x - x.low) <= 1e-12);
    assert.ok(Math.abs(stationerySite(book.model, "page").frame.translation.x - x.low) <= 1e-12);
    assert.ok(Math.abs(stationerySite(book.model, "grip").frame.translation.x - x.low) <= 1e-12);
    assert.equal(stationerySite(book.model, "grip").aperture, 0.02);
    const leaf = archetypeExtent(book.reader, "y", ["leaf"]);
    const edge = stationerySite(book.model, "page-edge");
    assert.ok(Math.abs(edge.frame.translation.x - x.high) <= 1e-12);
    assert.ok(Math.abs(edge.frame.translation.y - (leaf.low + leaf.high) / 2) <= 1e-12);
    assert.equal(edge.rides, "page");
    assert.equal(stationerySite(book.model, "face").rides, "hinge");
  });
});
