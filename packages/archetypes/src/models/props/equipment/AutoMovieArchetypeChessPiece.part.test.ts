import assert from "node:assert/strict";
import { test } from "vitest";

import { CHESS_PIECE_HEIGHTS } from "../../../internal/handheld-accessories/CHESS_PIECE_HEIGHTS";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeChessPiece as Piece } from "./AutoMovieArchetypeChessPiece";

test.each(Piece.KINDS)("stands the %s chess piece at its tournament height and mass", (kind) => {
  const part = Piece.part({ kind });
  assertObjectPart(part, {
    kg: Piece.REFERENCE[kind].mass,
    size: [undefined, CHESS_PIECE_HEIGHTS[kind], undefined],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["grip", "rest"]);
});

test("places rest at the base and grip on the stem of a white king", () =>
  readObjects({ king: Piece.part({ kind: "king", side: "white" }) }, ({ site }) => {
    assertTriple(site("king", "rest").at, [0, 0, 0], "rest");
    assertTriple(site("king", "rest").out, [0, -1, 0], "rest downward");
    const grip = site("king", "grip").at;
    assert.ok(grip[1] > 0.015 && grip[1] < 0.06, `stem grip at ${grip[1]}`);
  }));
