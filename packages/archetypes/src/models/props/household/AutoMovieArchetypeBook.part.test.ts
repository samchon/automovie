import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeBook } from "./AutoMovieArchetypeBook";

test("lays a closed book on its back and opens each of its hinges", () =>
  assertObjectPart(AutoMovieArchetypeBook.part(), { kg: 0.25, size: [0.133, 0.024, 0.206] }));

test("turns the front half, the cover and one leaf of a book about its spine", () =>
  readObjects({ book: AutoMovieArchetypeBook.part() }, ({ site }) => {
    const spine: number = -0.0665;
    // Laid open, the front half lies upside down beside the back one, as high as that is.
    const edge = site("book", "edge", { hinge: 180 });
    assertTriple(edge.at, [spine - 0.133, 0.012 - (0.0001 + 0.01165) / 2, 0], "edge of the pages");
    assertTriple(edge.out, [-1, 0, 0], "way of the edge");
    // The cover opens alone about the top of the pages, and with them it turns twice.
    assertTriple(
      site("book", "face", { cover: 180 }).at,
      [spine - 0.0665, 0.0237 - 0.0003, 0],
      "opened cover",
    );
    assertTriple(
      site("book", "face", { hinge: 180, cover: 180 }).at,
      [0, 0.0003 + 0.0003, 0],
      "cover folded right round",
    );
    const page = site("book", "page-edge", { page: 90 });
    assertTriple(page.at, [spine, 0.012 + 0.133, 0], "a leaf upright");
    assertTriple(
      site("book", "grip", { hinge: 180, page: 180 }).at,
      [spine, 0.012, 0],
      "hold at the spine",
    );
  }));

test("weighs an author's own book by its size and keeps its pages between thicker covers", () =>
  readObjects(
    { tome: AutoMovieArchetypeBook.part({ width: 0.2, length: 0.3, thickness: 0.05, cover: 0.003, leaf: 0.0002 }) },
    ({ site, weigh, extent }) => {
      const { mass } = weigh("tome");
      assert.ok(Math.abs(mass - 380 * 0.2 * 0.3 * 0.05) <= 1e-9, `${mass} kg`);
      assert.ok(Math.abs(extent("tome").max.y - 0.05) <= 1e-9, "thickness");
      assertTriple(site("tome", "cover-edge").at, [0.1, 0.0485, 0], "edge of the cover");
    },
  ));
