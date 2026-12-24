import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { STATIONERY_INPUTS } from "../../../executable/cases/internal/STATIONERY_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeBook } from "./AutoMovieArchetypeBook";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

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
      const cover = archetypeExtent(book.reader, "y", ["frontCover"]);
      assert.ok(Math.abs(front.high - cover.low) <= 1e-12 && Math.abs(cover.high - y.high) <= 1e-12, "the cover on the front pages");
      const backCover = archetypeExtent(book.reader, "y", ["backCover"]);
      assert.ok(Math.abs(backCover.low) <= 1e-12 && Math.abs(backCover.high - back.low) <= 1e-12, "the back pages on their cover");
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
    assert.equal(stationerySite(book.model, "edge").rides, "hinge");
    const cover = stationerySite(book.model, "cover");
    assert.equal(cover.rides, "hinge");
    assert.ok(Math.abs(cover.frame.translation.x - x.low) <= 1e-12);
    assert.equal(stationerySite(book.model, "face").rides, "cover");
    assert.equal(stationerySite(book.model, "cover-edge").rides, "cover");
    // The cover opens off the pages, which stay where they lie.
    const opened = archetypeExtent(book.reader, "x", ["frontCover"], { cover: [180] });
    assert.ok(Math.abs(opened.high - x.low) <= 1e-9, "the cover beside the book");
    const pages = archetypeExtent(book.reader, "x", ["front"], { cover: [180] });
    assert.ok(Math.abs(pages.low - x.low) <= 1e-12, "the pages in place");
  });

  test("compiles REFERENCE explicitly while still reporting omitted required dimensions or an oversized leaf", (): void => {
    const location = { file: "src/models/props/household/AutoMovieArchetypeBook.test.ts", line: 42, column: 22 };
    const book = prepareStationery(AutoMovieArchetypeBook.create({
      location,
      ...AutoMovieArchetypeBook.REFERENCE,
    }));
    const x = archetypeExtent(book.reader, "x");
    const y = archetypeExtent(book.reader, "y");
    const z = archetypeExtent(book.reader, "z");
    assert.ok(Math.abs(x.high - x.low - AutoMovieArchetypeBook.REFERENCE.width) <= 1e-12);
    assert.ok(Math.abs(y.high - y.low - AutoMovieArchetypeBook.REFERENCE.thickness) <= 1e-12);
    assert.ok(Math.abs(z.high - z.low - AutoMovieArchetypeBook.REFERENCE.length) <= 1e-12);
    for (const field of ["width", "length", "thickness", "leaf", "mass"] as const) {
      const partial: Record<string, unknown> = { location, ...AutoMovieArchetypeBook.REFERENCE };
      delete partial[field];
      const faulty = compiler.model.compile(
        AutoMovieArchetypeBook.create(partial as unknown as AutoMovieArchetypeBook.IParams),
      );
      const faults = requireDrawnFaults(faulty, `without ${field}`);
      assert.ok(faults.some(({ segments }): boolean => segments.includes(field)), field);
    }
    const thickLeaf = compiler.model.compile(AutoMovieArchetypeBook.create({
      location,
      ...AutoMovieArchetypeBook.REFERENCE,
      leaf: AutoMovieArchetypeBook.REFERENCE.thickness,
    }));
    const faults = requireDrawnFaults(thickLeaf);
    assert.ok(faults.some(({ segments }): boolean => segments.includes("leaf")));
  });
});
