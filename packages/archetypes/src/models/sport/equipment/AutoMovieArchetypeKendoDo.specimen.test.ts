import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeKendoDo } from "./AutoMovieArchetypeKendoDo";

test("The measured do separates the chest arc from the strike plate", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const pressed = {
      area: 0.01, rows: [{ force: 75, depth: 0.003 }, { force: 150, depth: 0.006 }],
      greatest: 0.008,
    };
    const part = AutoMovieArchetypeKendoDo.part({
      width: 0.4, height: 0.44, depth: 0.08, padThickness: 0.016,
      plateHeight: 0.28, wrap: 0.18, chestArc: 120, pressed,
      massKg: 1.35,
      colors: { plate: "#125368", pad: "#235391" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 1.35, "whole mass");
    for (const [member, color] of [
      ["do/plate", "#125368"],
      ["do/chest", "#235391"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    assert.deepEqual(product.rig!.materials!.find(({ id }) => id === "fabric")?.pressed, pressed);
    readPart(part, (reader) => {
      reader.stands("hidariDo", [0.14142135624, -0.08, 0.02727922061]);
      reader.stands("migiDo", [-0.14142135624, -0.08, 0.02727922061]);
    });
    readPartPieces(part, (piece) => {
      assertNear(piece("plate").x.size, 0.4, "plate x size");
      assertNear(piece("plate").y.low, -0.22, "plate y low");
      assertNear(piece("plate").y.high, 0.06, "plate y high");
      assertNear(piece("chest").y.high, 0.22, "chest y high");
    });
    readPartPieces(part, (_, points) => {
      const vertices = points("chest");
      for (const [x, y, z] of [
        [0.17320508076, 0.06, -0.01],
        [0.1593486743, 0.06, -0.018],
      ] as const)
        assert.ok(vertices.some(([a, b, c]) =>
          Math.abs(a - x) < 1e-6 && Math.abs(b - y) < 1e-6 && Math.abs(c - z) < 1e-6,
        ), "expected vertex " + [x, y, z].join(", "));
    }, "low");
  } finally {
    compiler.close();
  }
});
