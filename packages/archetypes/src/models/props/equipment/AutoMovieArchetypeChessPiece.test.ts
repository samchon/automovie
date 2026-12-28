import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TABLETOP_INPUTS } from "../../../executable/cases/internal/TABLETOP_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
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
    const entries = AutoMovieArchetypeChessPiece.KINDS.flatMap((kind) =>
      AutoMovieArchetypeChessPiece.SIDES.map(
        (side) =>
          [
            `${kind}-${side}`,
            AutoMovieArchetypeChessPiece.part({
              kg: TABLETOP_INPUTS.pieces[kind],
              kind,
              side,
            }),
          ] as const,
      ),
    );
    const fixture = openPartFixture(Object.fromEntries(entries));
    try {
      for (const kind of AutoMovieArchetypeChessPiece.KINDS)
        for (const side of AutoMovieArchetypeChessPiece.SIDES) {
          const id = `${kind}-${side}`;
          const ref = { type: "reference", target: "part-model", id } as const;
          const reader = requireArchetypeFixture(
            fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
          );
          const scene = requireArchetypeFixture(
            fixture.compiler.model.product(ref, { type: "scene" }),
          );
          const affordances = requireArchetypeFixture(
            fixture.compiler.model.product(ref, { type: "affordances" }),
          );
          const baseParts = scene.parts
            .map(({ id: partId }) => partId)
            .filter((partId) => partId === "base" || partId.startsWith("base:"));
          const height: number = HEIGHTS[kind];
          const y = archetypeExtent(reader, "y");
          assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - height) <= 1e-12, `${kind} ${side} height`);
          const base: number = archetypeExtent(reader, "x", baseParts).size;
          assert.ok(base / height >= 0.4 && base / height <= 0.5, `${kind} ${side} base ${base / height}`);
          assert.ok(archetypeExtent(reader, "x").size <= base + 1e-12, `${kind} ${side} the base is the widest part`);
          const rest = affordances.find((a) => a.id === "rest");
          assert.ok(rest !== undefined);
          assert.equal(rest.frame.translation.y, 0, `${kind} ${side} base socket on the floor`);
        }
    } finally {
      fixture.close();
    }
  });

  test("turns each knight's face to the other side", (): void => {
    const fixture = openPartFixture({
      white: AutoMovieArchetypeChessPiece.part({
        kg: TABLETOP_INPUTS.pieces.knight,
        kind: "knight",
        side: "white",
      }),
      black: AutoMovieArchetypeChessPiece.part({
        kg: TABLETOP_INPUTS.pieces.knight,
        kind: "knight",
        side: "black",
      }),
    });
    try {
      for (const [side, toward] of [["white", 1], ["black", -1]] as const) {
        const ref = { type: "reference", target: "part-model", id: side } as const;
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(ref, { tables: ["mesh"], sites: [] }),
        );
        const headParts = scene.parts
          .map(({ id }) => id)
          .filter((id) => id === "head" || id.startsWith("head:"));
        // The ears stand ahead of the head's middle and the mane behind it.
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

  test("crowns the queen with eight points and the rook with six merlons", (): void => {
    const fixture = openPartFixture({
      queen: AutoMovieArchetypeChessPiece.part({
        kg: TABLETOP_INPUTS.pieces.queen,
        kind: "queen",
        side: "black",
      }),
      rook: AutoMovieArchetypeChessPiece.part({
        kg: TABLETOP_INPUTS.pieces.rook,
        kind: "rook",
        side: "black",
      }),
    });
    try {
      for (const [kind, part, count] of [["queen", "point-", 8], ["rook", "merlon-", 6]] as const) {
        const ref = { type: "reference", target: "part-model", id: kind } as const;
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const copies = new Set(
          scene.parts.map(({ id }) => id.split(":")[0]!).filter((id) => id.startsWith(part)),
        );
        assert.equal(copies.size, count, kind);
      }
    } finally {
      fixture.close();
    }
  });

  test("takes the sizes of the head it wears, whatever its kind", (): void => {
    const fixture = openPartFixture({
      king: AutoMovieArchetypeChessPiece.part({
        kg: TABLETOP_INPUTS.pieces.king,
        kind: "king",
        side: "white",
        head: AutoMovieArchetypeChessPiece.HEADS.rook,
      }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "king" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const names = scene.parts.map(({ id }) => id.split(":")[0]!);
      assert.equal(names.some((id) => id === "cross" || id === "ball"), false);
      const merlonParts = scene.parts
        .map(({ id }) => id)
        .filter((id) => id === "merlon-0" || id.startsWith("merlon-0:"));
      const rookHead = AutoMovieArchetypeChessPiece.HEADS.rook;
      assert.equal(rookHead.type, "tower");
      assert.ok(
        Math.abs(archetypeExtent(reader, "y", merlonParts).size - rookHead.rise.merlon * HEIGHTS.king) <= 1e-9,
      );
      assert.ok(Math.abs(archetypeExtent(reader, "y").high - HEIGHTS.king) <= 1e-12);
    } finally {
      fixture.close();
    }
  });

  test("pinches the piece below the head", (): void => {
    const fixture = openPartFixture({
      queen: AutoMovieArchetypeChessPiece.part({
        kg: TABLETOP_INPUTS.pieces.queen,
        kind: "queen",
        side: "black",
      }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "queen" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      const grip: number = affordances.find((a) => a.id === "grip")!.frame.translation.y;
      assert.ok(grip > archetypeExtent(reader, "y", partsOf("body")).low && grip < archetypeExtent(reader, "y", partsOf("head")).high, `${grip}`);
    } finally {
      fixture.close();
    }
  });
});
