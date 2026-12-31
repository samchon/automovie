import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeKendoMen } from "./AutoMovieArchetypeKendoMen";

test("The men protects the throat below the grille and raises both shoulders", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const pressed = {
      area: 0.01, rows: [{ force: 75, depth: 0.003 }, { force: 150, depth: 0.006 }],
      greatest: 0.008,
    };
    const part = AutoMovieArchetypeKendoMen.part({
      width: 0.26, height: 0.32, depth: 0.28, padThickness: 0.018, crownHeight: 0.13,
      grilleHeight: 0.12, grilleBulge: 0.04, barDiameter: 0.006, bars: 12,
      throatWidth: 0.11, throatSwing: 43, shoulderLength: 0.22, shoulderDepth: 0.12,
      shoulderSpread: 30, shoulderSwing: 65, pressed,
      massKg: 1.4,
      colors: { pad: "#125368", grille: "#235391" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 1.4, "whole mass");
    for (const [member, color] of [
      ["men/shell", "#125368"],
      ["throatFlap/throatFlap", "#125368"],
      ["sideBarLeft", "#235391"],
      ["sideBarRight", "#235391"],
      ["middleBar", "#235391"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    assert.deepEqual(product.rig!.materials!.find(({ id }) => id === "fabric")?.pressed, pressed);
    readPart(part, (reader) => {
      reader.stands("wear", [0, 0.302, -0.02]);
      reader.stands("men", [0, 0.32, -0.02]);
      reader.stands("tsuki", [0, 0.0335, 0.14]);
    });
    const tsuki = product.sites!.find(({ id }) => id === "tsuki")?.surface;
    assert.ok(tsuki?.type === "patch");
    assert.equal(tsuki.outline.length, 4);
    for (const { x, z } of tsuki.outline) {
      assertNear(Math.abs(x), 0.055, "tsuki half width");
      assertNear(Math.abs(z), 0.0335, "tsuki half depth");
    }
    readPartPieces(part, (piece) => {
      assertNear(piece("sideBarLeft").y.low, 0.07, "sideBarLeft y low");
      assertNear(piece("sideBarLeft").y.high, 0.19, "sideBarLeft y high");
      assertNear(piece("sideBarLeft").x.high, 0.13, "sideBarLeft x high");
      assertNear(piece("sideBarLeft").z.size, 0.006, "sideBarLeft z size");
      assertNear(piece("shoulderLeft").z.size, 0.12, "shoulderLeft z size");
    });
    assert.equal(Object.keys(product.solids!).filter((id) => /grille\d+/.test(id)).length, 12);
    readPartPieces(part, (piece) => {
      assertNear(piece("shoulderLeft", { liftLeft: -30 }).y.size, 0.22, "straight flap");
      assertNear(piece("shoulderRight", { liftRight: -30 }).y.size, 0.22, "straight right flap");
    });
    readPart(part, (reader) => {
      reader.port("tsuki", { throat: 0 });
      reader.port("tsuki", { throat: 43 });
      reader.refuses({ throat: -1 }, { throat: 44 });
      reader.port("tsuki", { liftLeft: -30 });
      reader.port("tsuki", { liftLeft: 65 });
      reader.refuses({ liftLeft: -31 }, { liftLeft: 66 });
      reader.port("tsuki", { liftRight: -30 });
      reader.port("tsuki", { liftRight: 65 });
      reader.refuses({ liftRight: -31 }, { liftRight: 66 });
    });
    const minimum = readPartProducts(compiler, AutoMovieArchetypeKendoMen.part({ bars: 2 }));
    assert.deepEqual(minimum.errors, []);
    const grille = Object.keys(minimum.solids!).filter((id) => /grille\d/.test(id));
    assert.equal(grille.length, 2);
    for (const bar of ["grille0", "grille1"]) assert.ok(grille.some((id) => id.includes(bar)), bar);
    assert.equal(Object.keys(minimum.solids!).filter((id) => id.includes("middleBar")).length, 1);
    for (const bars of [1, 2.5]) {
      const broken = AutoMovieArchetypeKendoMen.part({ bars });
      const result = compiler.model.compile(AutoMovieArchetypePart.model("invalid", AutoMovieArchetypePart.use(broken)));
      assert.ok(!result.success);
      assert.ok(result.errors.some(({ kind, segments, value }) =>
        kind === "range" && segments.at(-1) === "bars" && value === bars,
      ), JSON.stringify(result.errors));
    }
  } finally {
    compiler.close();
  }
});
