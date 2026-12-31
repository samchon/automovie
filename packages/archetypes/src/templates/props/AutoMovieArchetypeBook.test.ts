import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeMeasure } from "../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeBook } from "./AutoMovieArchetypeBook";

test("declares a closed book with five paper leaves, three spine hinges and all sites", () => {
  const part = AutoMovieArchetypeBook.part();
  assert.equal(part.type, "assembly");
  assert.equal(part.base, "rig");
  assert.equal(part.totalKg, AutoMovieArchetypeBook.REFERENCE.mass);
  assert.ok(part.uses.backCover && part.uses.back && part.uses.leaf && part.uses.front && part.uses.frontCover);
  assert.equal(part.joins.hinge?.type, "hinge");
  assert.equal(part.joins.cover?.type, "hinge");
  assert.equal(part.joins.page?.type, "hinge");
  assert.ok(part.controls?.hinge && part.controls.cover && part.controls.page);
  assert.ok(
    part.sites?.grip &&
      part.sites.face &&
      part.sites.edge &&
      part.sites["cover-edge"] &&
      part.sites["page-edge"],
  );
});

test("uses density mass rule when authored dimensions omit explicit kg", () => {
  const width = AutoMovieArchetypeMeasure.quantity("w");
  const part = AutoMovieArchetypeBook.part({ width, colors: { cover: "#223344" } });
  assert.equal(part.totalKg, undefined);
  const backCover = part.uses.backCover?.part;
  assert.ok(backCover && typeof backCover === "object" && "type" in backCover && backCover.type === "leaf");
  assert.equal(backCover.element.weight.type, "density");
});
