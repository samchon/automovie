import assert from "node:assert/strict";
import { test } from "vitest";

import { STATIONERY_INPUTS } from "../../../executable/cases/internal/STATIONERY_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeBook } from "./AutoMovieArchetypeBook";

const near = (actual: number, expected: number, what: string, within: number = 1e-12): void =>
  assert.ok(Math.abs(actual - expected) <= within, `${what}: ${actual} vs ${expected}`);

test("a book stacks its pages between two covers that open about the spine", (): void => {
  const { reader, model } = prepareStationery(
    AutoMovieArchetypeBook.create({ ...STATIONERY_INPUTS.book, width: 0.13, length: 0.2, thickness: 0.02 }, 1),
  );
  const pile = ["backCover", "back", "leaf", "front", "frontCover"]
    .map((id) => archetypeExtent(reader, "y", [id]));
  near(pile[0]!.low, 0, "the back cover on the table");
  pile.slice(1).forEach(({ low }, i) => near(low, pile[i]!.high, `layer ${i + 1} on the one below`));
  near(pile[4]!.high, 0.02, "the closed thickness");

  const x = archetypeExtent(reader, "x");
  for (const id of ["hinge", "page", "grip", "cover"])
    near(stationerySite(model, id).frame.translation.x, x.low, `${id} on the spine`);
  assert.equal(stationerySite(model, "grip").aperture, 0.02);
  const edge = stationerySite(model, "page-edge").frame.translation;
  near(edge.x, x.high, "the leaf's free edge");
  near(edge.y, (pile[2]!.low + pile[2]!.high) / 2, "the middle of the leaf");
  near(stationerySite(model, "face").frame.translation.y, 0.02, "the face on the front cover");
  assert.deepEqual(
    ["page-edge", "edge", "cover", "face", "cover-edge"].map((id) => stationerySite(model, id).rides),
    ["page", "hinge", "hinge", "cover", "cover"],
  );

  const opened = { cover: [180] };
  near(archetypeExtent(reader, "x", ["frontCover"], opened).high, x.low, "the cover beside the book", 1e-9);
  near(archetypeExtent(reader, "x", ["front"], opened).low, x.low, "the pages in place");
});
