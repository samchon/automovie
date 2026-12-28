import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TABLETOP_INPUTS } from "../../../executable/cases/internal/TABLETOP_INPUTS";
import { markCentre } from "../../../internal/test/archetypes/markCentre";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeChessBoard } from "./AutoMovieArchetypeChessBoard";

/** FIDE Handbook C.02 section 3.3: a square 5 to 6 cm on its side. */
const FIDE_SQUARE: readonly [number, number] = [0.05, 0.06];
const { mass: BOARD_MASS, ...BOARD_DIMS } = TABLETOP_INPUTS.board;

describe("AutoMovieArchetypeChessBoard", (): void => {
  test("centres 64 sockets on the top face, one FIDE square apart, a1 at White's left hand, +X -Z, and h8 at -X +Z", (): void => {
    const fixture = openPartFixture({
      board: AutoMovieArchetypeChessBoard.part({ ...BOARD_DIMS, kg: BOARD_MASS }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "board" } as const;
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const site = (id: string) => {
        const found = affordances.find((a) => a.id === id);
        assert.ok(found, id);
        return found;
      };
      const top: number = site("top").frame.translation.y;
      const a1 = site("a1").frame.translation;
      const b1 = site("b1").frame.translation;
      const a2 = site("a2").frame.translation;
      const h8 = site("h8").frame.translation;
      const square: number = a1.x - b1.x;
      assert.ok(square >= FIDE_SQUARE[0] && square <= FIDE_SQUARE[1], `square ${square}`);
      assert.ok(Math.abs(a2.z - a1.z - square) <= 1e-12 && Math.abs(a2.x - a1.x) <= 1e-12, "a rank is one square along +Z");
      assert.ok(Math.abs(h8.x + a1.x) <= 1e-12 && Math.abs(h8.z + a1.z) <= 1e-12, "the grid is centred");
      assert.ok(Math.abs(a1.x - h8.x - 7 * square) <= 1e-12, "eight files");
      const sockets = affordances.filter((affordance): boolean => /^[a-h][1-8]$/.test(affordance.id));
      assert.equal(sockets.length, 64);
      for (const socket of sockets) assert.ok(Math.abs(socket.frame.translation.y - top) <= 1e-12, socket.id);
    } finally {
      fixture.close();
    }
  });

  test("paints a1 and every second square after it dark, each under its own socket", (): void => {
    const fixture = openPartFixture({
      board: AutoMovieArchetypeChessBoard.part({
        square: 0.05, border: 0.03, thickness: 0.02, kg: 1.6,
      }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "board" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["mesh"], sites: [] }),
      );
      const dark = scene.parts.map(({ id }) => id).filter((id) => id.startsWith("dark-"));
      const darkNames = dark.map((id) => id.split(":")[0]!);
      assert.equal(dark.length, 32);
      assert.ok(darkNames.includes("dark-a1") && darkNames.includes("dark-h8") && !darkNames.includes("dark-h1"), "a light square at White's right");
      for (const id of dark) {
        const at = markCentre(reader, id);
        const socket = affordances.find((a) => a.id === id.split(":")[0]!.slice("dark-".length))?.frame.translation;
        assert.ok(socket !== undefined, id);
        for (const axis of ["x", "z"] as const) assert.ok(Math.abs(at[axis] - socket[axis]) <= 1e-9, `${id} ${axis}`);
        assert.ok(Math.abs(at.y - socket.y) <= 1e-4, `${id} y`);
      }
    } finally {
      fixture.close();
    }
  });

  test("lays the playing surface over the whole square board, a border ringing the squares", (): void => {
    const fixture = openPartFixture({
      board: AutoMovieArchetypeChessBoard.part({ ...BOARD_DIMS, kg: BOARD_MASS }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "board" } as const;
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const site = (id: string) => {
        const found = affordances.find((a) => a.id === id);
        assert.ok(found, id);
        return found;
      };
      const extent = fixture.extent("board");
      const xSize: number = extent.max.x - extent.min.x;
      const zSize: number = extent.max.z - extent.min.z;
      const surface = site("top");
      assert.ok(surface.surface?.type === "patch");
      const xs = surface.surface.outline.map(({ x }) => x);
      assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - xSize) <= 1e-12, "the surface spans the board");
      assert.ok(Math.abs(zSize - xSize) <= 1e-12, "a square board");
      const corner: number = site("a1").frame.translation.x;
      const square: number = site("a1").frame.translation.x - site("b1").frame.translation.x;
      assert.ok(corner + square / 2 < extent.max.x, "a border rings the squares");
    } finally {
      fixture.close();
    }
  });
});
