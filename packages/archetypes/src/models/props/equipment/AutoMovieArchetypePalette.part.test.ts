import assert from "node:assert/strict";
import { test } from "vitest";

import { PALETTE_SIZES } from "../../../internal/handheld-accessories/PALETTE_SIZES";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePalette as Palette } from "./AutoMovieArchetypePalette";

test.each(Palette.KINDS)("lays the %s board centred at its reference size and mass", (kind) => {
  const ref = PALETTE_SIZES[kind];
  const part = Palette.part({ kind });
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
  readObjects({ board: Palette.part({ kind: "palette" }) }, ({ site }) => {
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
