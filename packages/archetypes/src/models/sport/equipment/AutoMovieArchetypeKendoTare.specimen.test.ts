import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeKendoTare } from "./AutoMovieArchetypeKendoTare";

test("The belt carries three front flaps ahead of the shorter rear flaps", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const pressed = {
      area: 0.01, rows: [{ force: 75, depth: 0.003 }, { force: 150, depth: 0.006 }],
      greatest: 0.008,
    };
    const part = AutoMovieArchetypeKendoTare.part({
      width: 0.45, height: 0.24, depth: 0.025, padThickness: 0.015, beltHeight: 0.06,
      beltTurn: 30, beltBend: 48, flapWidth: 0.14, flapSwing: 60,
      rearFlapWidth: 0.12, rearFlapHeight: 0.18, pressed,
      massKg: 0.58,
      colors: { pad: "#125368" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 0.58, "whole mass");
    for (const [member, color] of [
      ["belt/belt", "#125368"],
      ["middleFlap/flap", "#125368"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    assert.deepEqual(product.rig!.materials!.find(({ id }) => id === "fabric")?.pressed, pressed);
    readPartPieces(part, (piece) => {
      assertNear(piece("middleFlap").x.size, 0.14, "middleFlap x size");
      assertNear(piece("middleFlap").y.size, 0.24, "middleFlap y size");
      assertNear(piece("middleFlap").z.size, 0.015, "middleFlap z size");
      assertNear(piece("middleFlap").z.low, 0.025, "middleFlap z low");
      assertNear(piece("rearLeftFlap").y.size, 0.18, "rearLeftFlap y size");
      assertNear(piece("rearLeftFlap").y.high, -0.03, "rearLeftFlap y high");
      assertNear(piece("panel").y.size, 0.06, "panel y size");
    });
    readPartPieces(part, (piece) => {
      const flat = { wrapLeft: -30, wrapRight: -30 };
      assertNear(piece("panel", flat).x.size, 0.45, "belt laid flat");
      assertNear(piece("rearLeftFlap", flat).x.size, 0.12, "rear flap");
    });
    readPart(part, (reader) => {
      reader.port("wear", { wrapLeft: -30 });
      reader.port("wear", { wrapLeft: 48 });
      reader.refuses({ wrapLeft: -31 }, { wrapLeft: 49 });
      reader.port("wear", { hangMiddle: 0 });
      reader.port("wear", { hangMiddle: 60 });
      reader.refuses({ hangMiddle: -1 }, { hangMiddle: 61 });
    });
  } finally {
    compiler.close();
  }
});
