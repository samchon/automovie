import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeKendoKote } from "./AutoMovieArchetypeKendoKote";

test("The cuff ends at the wrist and clears the open thumb of the kote", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const pressed = {
      area: 0.01, rows: [{ force: 75, depth: 0.003 }, { force: 150, depth: 0.006 }],
      greatest: 0.008,
    };
    const part = AutoMovieArchetypeKendoKote.part({
      hand: "right", width: 0.14, height: 0.32, depth: 0.11, padThickness: 0.012,
      cuffLength: 0.16, cuffDiameter: 0.12, wristBend: 42, wearReach: 0.06,
      strikeReach: 0.05, thumbDiameter: 0.06, thumbLength: 0.09, thumbGap: 120,
      thumbSpread: 30, pressed,
      massKg: 0.29,
      colors: { cuff: "#125368", pad: "#235391" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 0.29, "whole mass");
    for (const [member, color] of [
      ["cuff/cuff", "#125368"],
      ["mitten/palm", "#235391"],
      ["thumbTip", "#235391"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    assert.deepEqual(product.rig!.materials!.find(({ id }) => id === "fabric")?.pressed, pressed);
    readPart(part, (reader) => {
      reader.stands("kote", [0, 0.11, -0.06]);
      reader.stands("wear", [0, 0.22, -0.043]);
    });
    readPartPieces(part, (piece) => {
      assertNear(piece("cuff").y.size, 0.16, "cuff y size");
      assertNear(piece("cuff").x.size, 0.12, "cuff x size");
      assertNear(piece("palm").y.size, 0.06, "palm y size");
      assertNear(piece("thumbTip").z.size, 0.06, "thumbTip z size");
      assertNear(piece("thumbTip").x.high, 0.1409807621135332, "thumbTip x high");
      assertNear(piece("tip").y.high, 0.32, "tip y high");
    });
    readPartPieces(part, (_, points) => {
      const vertices = points("palm");
      for (const [x, y, z] of [
        [0.035, 0.16, 0.0476313972],
      ] as const)
        assert.ok(vertices.some(([a, b, c]) =>
          Math.abs(a - x) < 1e-6 && Math.abs(b - y) < 1e-6 && Math.abs(c - z) < 1e-6,
        ), "expected vertex " + [x, y, z].join(", "));
    }, "low");
    readPart(part, (reader) => {
      reader.port("wear", { wrist: 0 });
      reader.port("wear", { wrist: 42 });
      reader.refuses({ wrist: -1 }, { wrist: 43 });
    });
  } finally {
    compiler.close();
  }
});
