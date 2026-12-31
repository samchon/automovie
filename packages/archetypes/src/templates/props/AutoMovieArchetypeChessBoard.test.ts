import assert from "node:assert/strict";
import { test } from "vitest";

import { markCentre } from "../../internal/test/archetypes/markCentre";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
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

test("centres 64 square sockets one square apart inside the board border", () => {
  const fixture = openPartFixture({ board: AutoMovieArchetypeChessBoard.part() });
  try {
    const modelRef = { type: "reference", target: "part-model", id: "board" } as const;
    const affordances = requireArchetypeFixture(fixture.compiler.model.product(modelRef, { type: "affordances" }));
    const site = (id: string) => {
      const found = affordances.find((a) => a.id === id);
      assert.ok(found, id);
      return found;
    };
    const top = site("top").frame.translation.y;
    const a1 = site("a1").frame.translation;
    const b1 = site("b1").frame.translation;
    const a2 = site("a2").frame.translation;
    const h8 = site("h8").frame.translation;
    const square = a1.x - b1.x;
    assert.ok(Math.abs(square - ref.square) <= 1e-12, `square ${square}`);
    assert.ok(Math.abs(a2.z - a1.z - square) <= 1e-12 && Math.abs(a2.x - a1.x) <= 1e-12, "rank spacing");
    assert.ok(Math.abs(h8.x + a1.x) <= 1e-12 && Math.abs(h8.z + a1.z) <= 1e-12, "grid centred");
    const sockets = affordances.filter((a) => /^[a-h][1-8]$/.test(a.id));
    assert.equal(sockets.length, 64);
    for (const s of sockets) assert.ok(Math.abs(s.frame.translation.y - top) <= 1e-12, s.id);
    const extent = fixture.extent("board");
    const topSurface = site("top");
    assert.ok(topSurface.surface?.type === "patch");
    const xs = topSurface.surface.outline.map(({ x }) => x);
    assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - (extent.max.x - extent.min.x)) <= 1e-12, "top spans board");
    assert.ok(a1.x + square / 2 < extent.max.x, "border rings squares");
  } finally {
    fixture.close();
  }
});

test("paints a1 and every second square after it dark under its own socket", () => {
  const fixture = openPartFixture({ board: AutoMovieArchetypeChessBoard.part({ square: 0.05, border: 0.03, thickness: 0.02, kg: 1.6 }) });
  try {
    const modelRef = { type: "reference", target: "part-model", id: "board" } as const;
    const scene = requireArchetypeFixture(fixture.compiler.model.product(modelRef, { type: "scene" }));
    const affordances = requireArchetypeFixture(fixture.compiler.model.product(modelRef, { type: "affordances" }));
    const reader = requireArchetypeFixture(fixture.compiler.model.prepare(modelRef, { tables: ["mesh"], sites: [] }));
    const dark = scene.parts.map(({ id }) => id).filter((id) => id.startsWith("dark-"));
    const darkNames = dark.map((id) => id.split(":")[0]!);
    assert.equal(dark.length, 32);
    assert.ok(darkNames.includes("dark-a1") && darkNames.includes("dark-h8") && !darkNames.includes("dark-h1"), "light square at White's right");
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
