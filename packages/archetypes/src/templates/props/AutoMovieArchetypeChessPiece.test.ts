import assert from "node:assert/strict";
import { test } from "vitest";

import { CHESS_PIECE_HEIGHTS } from "../../internal/templates/props-equipment/legacy/handheld-accessories/CHESS_PIECE_HEIGHTS";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { assertPartColorChange } from "../../internal/test/parts/assertPartColorChange";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeChessPiece } from "./AutoMovieArchetypeChessPiece";

test("applies the selected finish to the drawn parts at both detail levels", () =>
  assertPartColorChange((color) => AutoMovieArchetypeChessPiece.part({ kind: "king", side: "white", colors: { white: color } })));

test.each(AutoMovieArchetypeChessPiece.KINDS)("stands the %s chess piece at its tournament height and mass", (kind) => {
  const part = AutoMovieArchetypeChessPiece.part({ kind });
  assertObjectPart(part, {
    kg: AutoMovieArchetypeChessPiece.REFERENCE[kind].mass,
    size: [undefined, CHESS_PIECE_HEIGHTS[kind], undefined],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["grip", "rest"]);
});

test("places rest at the base and grip on the stem of a white king", () =>
  readObjects({ king: AutoMovieArchetypeChessPiece.part({ kind: "king", side: "white" }) }, ({ site }) => {
    assertTriple(site("king", "rest").at, [0, 0, 0], "rest");
    assertTriple(site("king", "rest").out, [0, -1, 0], "rest downward");
    const grip = site("king", "grip").at;
    assert.ok(grip[1] > 0.015 && grip[1] < 0.06, `stem grip at ${grip[1]}`);
  }));

test("places the pinch below turned, carved and hollow heads of the stated heights", () => {
  const sizes = {
    height: 0.09, base: 0.04, headWidth: 0.024, headHeight: 0.025,
    collar: 0.022, foot: 0.015, stem: 0.016, build: { grip: 0.5 },
    side: "white", colors: { white: "#eec487" },
  } as const;
  readObjects({
    king: AutoMovieArchetypeChessPiece.part({ ...sizes, kind: "king", finial: 0.01 }),
    knight: AutoMovieArchetypeChessPiece.part({ ...sizes, kind: "knight", headThickness: 0.014 }),
    rook: AutoMovieArchetypeChessPiece.part({ ...sizes, kind: "rook", merlon: 0.006, wall: 0.003 }),
  }, ({ site, extent }) => {
    assertTriple(site("king", "grip").at, [0, 0.035, 0], "below the finial");
    for (const id of ["knight", "rook"]) {
      assertTriple(site(id, "grip").at, [0, 0.04, 0], id);
      assert.ok(Math.abs(extent(id).max.y - 0.09) < 1e-6);
    }
  });
});
