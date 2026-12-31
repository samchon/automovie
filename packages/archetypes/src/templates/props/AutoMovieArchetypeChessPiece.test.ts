import assert from "node:assert/strict";
import { test } from "vitest";

import { CHESS_PIECE_HEIGHTS } from "../../internal/templates/chess-piece/handheld-accessories/CHESS_PIECE_HEIGHTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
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

test("turns each knight face toward its opponent", () => {
  const fixture = openPartFixture({
    white: AutoMovieArchetypeChessPiece.part({ kind: "knight", side: "white" }),
    black: AutoMovieArchetypeChessPiece.part({ kind: "knight", side: "black" }),
  });
  try {
    for (const [side, toward] of [["white", 1], ["black", -1]] as const) {
      const ref = { type: "reference", target: "part-model", id: side } as const;
      const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
      const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["mesh"], sites: [] }));
      const headParts = scene.parts.map(({ id }) => id).filter((id) => id === "head" || id.startsWith("head:"));
      let ears = { y: -Infinity, z: 0 };
      for (const id of headParts) {
        const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", part: id, state: {} }));
        for (let index = 0; index < mesh.positions.length; index += 3)
          if (mesh.positions[index + 1]! > ears.y)
            ears = { y: mesh.positions[index + 1]!, z: mesh.positions[index + 2]! };
      }
      assert.ok(ears.z * toward > 0, `${side}: ${ears.z}`);
    }
  } finally {
    fixture.close();
  }
});

test("crowns the queen with eight points and the rook with six merlons, and accepts head overrides", () => {
  const fixture = openPartFixture({
    queen: AutoMovieArchetypeChessPiece.part({ kind: "queen", side: "black" }),
    rook: AutoMovieArchetypeChessPiece.part({ kind: "rook", side: "black" }),
    towerKing: AutoMovieArchetypeChessPiece.part({ kind: "king", side: "white", head: AutoMovieArchetypeChessPiece.HEADS.rook }),
  });
  try {
    for (const [id, prefix, count] of [["queen", "point-", 8], ["rook", "merlon-", 6]] as const) {
      const ref = { type: "reference", target: "part-model", id } as const;
      const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
      const copies = new Set(scene.parts.map(({ id: partId }) => partId.split(":")[0]!).filter((partId) => partId.startsWith(prefix)));
      assert.equal(copies.size, count, id);
    }
    const kingRef = { type: "reference", target: "part-model", id: "towerKing" } as const;
    const kingScene = requireArchetypeFixture(fixture.compiler.model.product(kingRef, { type: "scene" }));
    const kingReader = requireArchetypeFixture(fixture.compiler.model.prepare(kingRef, { tables: ["extent"], sites: [] }));
    const names = kingScene.parts.map(({ id }) => id.split(":")[0]!);
    assert.equal(names.some((id) => id === "cross" || id === "ball"), false);
    const merlonParts = kingScene.parts.map(({ id }) => id).filter((id) => id === "merlon-0" || id.startsWith("merlon-0:"));
    const rookHead = AutoMovieArchetypeChessPiece.HEADS.rook;
    assert.equal(rookHead.type, "tower");
    assert.ok(Math.abs(archetypeExtent(kingReader, "y", merlonParts).size - rookHead.rise.merlon * CHESS_PIECE_HEIGHTS.king) <= 1e-9);
    assert.ok(Math.abs(archetypeExtent(kingReader, "y").high - CHESS_PIECE_HEIGHTS.king) <= 1e-12);
  } finally {
    fixture.close();
  }
});
