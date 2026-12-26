import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TABLETOP_INPUTS } from "../../../executable/cases/internal/TABLETOP_INPUTS";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeChessPiece } from "./AutoMovieArchetypeChessPiece";

/**
 * FIDE Handbook C.02 section 3.3: the pieces' heights, and a base 40 to 50
 * percent of the height across.
 */
const HEIGHTS: Readonly<Record<AutoMovieArchetypeChessPiece.Kind, number>> = {
  king: 0.095,
  queen: 0.085,
  bishop: 0.07,
  knight: 0.06,
  rook: 0.055,
  pawn: 0.05,
};

describe("AutoMovieArchetypeChessPiece", (): void => {
  test("stands each piece of either side at FIDE's height on a base 40 to 50 percent of it, the widest part", (): void => {
    for (const kind of AutoMovieArchetypeChessPiece.KINDS)
      for (const side of AutoMovieArchetypeChessPiece.SIDES) {
        const { reader, model: piece } = prepareStationery(AutoMovieArchetypeChessPiece.create({ mass: TABLETOP_INPUTS.pieces[kind], kind, side }));
        const height: number = HEIGHTS[kind];
        const y = archetypeExtent(reader, "y");
        assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - height) <= 1e-12, `${kind} ${side} height`);
        const base: number = archetypeExtent(reader, "x", ["base"]).size;
        assert.ok(base / height >= 0.4 && base / height <= 0.5, `${kind} ${side} base ${base / height}`);
        assert.ok(archetypeExtent(reader, "x").size <= base + 1e-12, `${kind} ${side} the base is the widest part`);
        assert.equal(stationerySite(piece, "rest").frame.translation.y, 0, `${kind} ${side} base socket on the floor`);
      }
  });

  test("turns each knight's face to the other side", (): void => {
    for (const [side, toward] of [["white", 1], ["black", -1]] as const) {
      const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeChessPiece.create({
        mass: TABLETOP_INPUTS.pieces.knight, kind: "knight", side,
      })));
      const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["mesh"], sites: [] }));
      // The ears stand ahead of the head's middle and the mane behind it.
      let ears = { y: -Infinity, z: 0 };
      for (const id of publishedParts({ compiler, publication }, "head")) {
        const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", part: id, state: {} }));
        for (let index = 0; index < mesh.positions.length; index += 3)
          if (mesh.positions[index + 1]! > ears.y)
            ears = { y: mesh.positions[index + 1]!, z: mesh.positions[index + 2]! };
      }
      assert.ok(ears.z * toward > 0, `${side}: ${ears.z}`);
    }
  });

  test("crowns the queen with eight points and the rook with six merlons", (): void => {
    for (const [kind, part, count] of [["queen", "point-", 8], ["rook", "merlon-", 6]] as const) {
      const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeChessPiece.create({
        mass: TABLETOP_INPUTS.pieces[kind], kind, side: "black",
      })));
      const copies = new Set(requireArchetypeFixture(compiler.model.product(publication, { type: "features" }))
        .map(({ source }) => String(source.path[0]))
        .filter((id) => id.startsWith(part)));
      assert.equal(copies.size, count, kind);
    }
  });

  test("takes the sizes of the head it wears, whatever its kind", (): void => {
    const { reader, model: piece } = prepareStationery(AutoMovieArchetypeChessPiece.create({
      mass: TABLETOP_INPUTS.pieces.king, kind: "king", side: "white", head: AutoMovieArchetypeChessPiece.HEADS.rook,
    }));
    assert.equal(piece.dimensions.finial, undefined);
    assert.ok(Math.abs(archetypeExtent(reader, "y", ["merlon-0"]).size - piece.dimensions.merlon!) <= 1e-9);
    assert.ok(Math.abs(archetypeExtent(reader, "y").high - HEIGHTS.king) <= 1e-12);
  });

  test("pinches the piece below the head", (): void => {
    const { reader, model: piece } = prepareStationery(AutoMovieArchetypeChessPiece.create({ mass: TABLETOP_INPUTS.pieces.queen, kind: "queen", side: "black" }));
    const grip: number = stationerySite(piece, "grip").frame.translation.y;
    assert.ok(grip > archetypeExtent(reader, "y", ["body"]).low && grip < archetypeExtent(reader, "y", ["head"]).high, `${grip}`);
  });
});
