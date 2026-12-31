import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeChessBoard } from "./AutoMovieArchetypeChessBoard";

const ref = AutoMovieArchetypeChessBoard.REFERENCE;
const side: number = 8 * ref.square + 2 * ref.border;

test("lays the tournament chessboard flat at its reference size and mass", () => {
  const part = AutoMovieArchetypeChessBoard.part();
  assertObjectPart(part, {
    kg: ref.mass,
    size: [side, ref.thickness, side],
    tolerance: 2e-4,
  });
  assert.equal(Object.keys(part.sites!).length, 65);
  assert.ok("a1" in part.sites! && "h8" in part.sites! && "top" in part.sites!);
});

test("places a1 at +X,-Z and h8 at -X,+Z on the upper face", () =>
  readObjects({ board: AutoMovieArchetypeChessBoard.part() }, ({ site }) => {
    const corner: number = 3.5 * ref.square;
    assertTriple(site("board", "a1").at, [corner, ref.thickness, -corner], "a1");
    assertTriple(site("board", "h8").at, [-corner, ref.thickness, corner], "h8");
    assertTriple(site("board", "top").at, [0, ref.thickness, 0], "top");
  }));
