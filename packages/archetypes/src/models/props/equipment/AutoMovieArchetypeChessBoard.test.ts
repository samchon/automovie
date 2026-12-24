import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TABLETOP_INPUTS } from "../../../executable/cases/internal/TABLETOP_INPUTS";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { markCentre } from "../../../internal/test/archetypes/markCentre";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeChessBoard } from "./AutoMovieArchetypeChessBoard";

/** FIDE Handbook C.02 section 3.3: a square 5 to 6 cm on its side. */
const FIDE_SQUARE: readonly [number, number] = [0.05, 0.06];

describe("AutoMovieArchetypeChessBoard", (): void => {
  test("centres 64 sockets on the top face, one FIDE square apart, a1 at White's left hand, +X -Z, and h8 at -X +Z", (): void => {
    const { reader, model: board } = prepareStationery(AutoMovieArchetypeChessBoard.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeChessBoard.test.ts", line: 14, column: 56 }, ...TABLETOP_INPUTS.board }));
    const top: number = archetypeExtent(reader, "y").high;
    const a1 = stationerySite(board, "a1").frame.translation;
    const b1 = stationerySite(board, "b1").frame.translation;
    const a2 = stationerySite(board, "a2").frame.translation;
    const h8 = stationerySite(board, "h8").frame.translation;
    const square: number = a1.x - b1.x;
    assert.ok(square >= FIDE_SQUARE[0] && square <= FIDE_SQUARE[1], `square ${square}`);
    assert.ok(Math.abs(a2.z - a1.z - square) <= 1e-12 && Math.abs(a2.x - a1.x) <= 1e-12, "a rank is one square along +Z");
    assert.ok(Math.abs(h8.x + a1.x) <= 1e-12 && Math.abs(h8.z + a1.z) <= 1e-12, "the grid is centred");
    assert.ok(Math.abs(a1.x - h8.x - 7 * square) <= 1e-12, "eight files");
    const sockets = board.affordances.filter((affordance): boolean => /^[a-h][1-8]$/.test(affordance.id));
    assert.equal(sockets.length, 64);
    for (const socket of sockets) assert.ok(Math.abs(socket.frame.translation.y - top) <= 1e-12, socket.id);
  });

  test("paints a1 and every second square after it dark, each under its own socket", (): void => {
    const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeChessBoard.create({
      location: { file: "src/models/props/equipment/AutoMovieArchetypeChessBoard.test.ts", line: 35, column: 73 },
      square: 0.05, border: 0.03, thickness: 0.02, mass: 1.6,
    })));
    const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["mesh"], sites: [] }));
    const dark = publication.model.parts.map(({ id }) => id).filter((id) => id.startsWith("dark-"));
    assert.equal(dark.length, 32);
    assert.ok(dark.includes("dark-a1") && dark.includes("dark-h8") && !dark.includes("dark-h1"), "a light square at White's right");
    for (const id of dark) {
      const at = markCentre(reader, id);
      const socket = stationerySite(publication.model, id.slice("dark-".length)).frame.translation;
      for (const axis of ["x", "y", "z"] as const) assert.ok(Math.abs(at[axis] - socket[axis]) <= 1e-9, `${id} ${axis}`);
    }
  });

  test("lays the playing surface over the whole square board, a border ringing the squares", (): void => {
    const { reader, model: board } = prepareStationery(AutoMovieArchetypeChessBoard.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeChessBoard.test.ts", line: 31, column: 56 }, ...TABLETOP_INPUTS.board, id: "board" }));
    assert.equal(board.id, "board");
    const x = archetypeExtent(reader, "x");
    const surface = stationerySite(board, "top");
    assert.ok(Math.abs((surface.width ?? 0) - x.size) <= 1e-12, "the surface spans the board");
    assert.ok(Math.abs(archetypeExtent(reader, "z").size - x.size) <= 1e-12, "a square board");
    const corner: number = stationerySite(board, "a1").frame.translation.x;
    const square: number = stationerySite(board, "a1").frame.translation.x - stationerySite(board, "b1").frame.translation.x;
    assert.ok(corner + square / 2 < x.high, "a border rings the squares");
  });
});
