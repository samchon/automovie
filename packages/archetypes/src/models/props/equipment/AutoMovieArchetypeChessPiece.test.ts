import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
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
        const piece = requireArchetypeFixture(AutoMovieArchetypeChessPiece.create({ kind, side }));
        const height: number = HEIGHTS[kind];
        const y = archetypeExtent(piece, "y");
        assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - height) <= 1e-12, `${kind} ${side} height`);
        const base: number = archetypeExtent(piece, "x", ["base"]).size;
        assert.ok(base / height >= 0.4 && base / height <= 0.5, `${kind} ${side} base ${base / height}`);
        assert.ok(archetypeExtent(piece, "x").size <= base + 1e-12, `${kind} ${side} the base is the widest part`);
        assert.equal(piece.affordance("base").frame.translation.y, 0, `${kind} ${side} base socket on the floor`);
      }
  });

  test("pinches the piece below the head", (): void => {
    const piece = requireArchetypeFixture(AutoMovieArchetypeChessPiece.create({ kind: "queen", side: "black" }));
    const grip: number = piece.affordance("grip").frame.translation.y;
    assert.ok(grip > archetypeExtent(piece, "y", ["body"]).low && grip < archetypeExtent(piece, "y", ["head"]).high, `${grip}`);
  });
});
