import assert from "node:assert/strict";
import { test } from "vitest";

import { PALETTE_SIZES } from "../../internal/templates/props-equipment/handheld-accessories/PALETTE_SIZES";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePalette } from "./AutoMovieArchetypePalette";

test.each(AutoMovieArchetypePalette.KINDS)("lays the %s board centred at its reference size and mass", (kind) => {
  const ref = PALETTE_SIZES[kind];
  const part = AutoMovieArchetypePalette.part({ kind });
  assertObjectPart(part, {
    kg: ref.mass,
    size: [ref.width, ref.thickness, ref.depth],
    foot: -0.5 * ref.thickness,
    tolerance: 5e-4,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["face", "grip"]);
});

test("places grip inset from the -X edge and face on the upper side", () => {
  const ref = PALETTE_SIZES.palette;
  readObjects({ board: AutoMovieArchetypePalette.part({ kind: "palette" }) }, ({ site }) => {
    assertTriple(
      site("board", "grip").at,
      [ref.inset - 0.5 * ref.width, -0.5 * ref.thickness, 0],
      "thumb hold",
    );
    assertTriple(site("board", "grip").out, [0, -1, 0], "grip faces down");
    assertTriple(site("board", "face").at, [0.5 * ref.held, 0.5 * ref.thickness, 0], "face");
    assertTriple(site("board", "face").out, [0, 1, 0], "face up");
  });
});

test("allows an unperforated fabric form with a measured sheet", () =>
  readObjects({
    cloth: AutoMovieArchetypePalette.part({
      kind: "cloth", width: 0.28, depth: 0.21, thickness: 0.002, held: 0.06,
      inset: 0.025, holdLength: 0.04, form: { hole: false, material: "fabric" },
      sheet: { fabric: { bending: 1e-4 }, source: "woven cloth" },
    }),
  }, ({ site }) => {
    assertTriple(site("cloth", "grip").at, [-0.115, -0.001, 0], "pinch");
    assertTriple(site("cloth", "face").at, [0.03, 0.001, 0], "working area");
  }));
