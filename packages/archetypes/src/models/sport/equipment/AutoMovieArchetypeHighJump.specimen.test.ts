import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeHighJump } from "./AutoMovieArchetypeHighJump";

function painted(product: ReturnType<typeof readPartProducts>, member: string, expected: string): void {
  const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(`/${member}:`));
  assert.ok(pieces.length > 0, member);
  for (const [id, look] of pieces) assert.equal(look.color, expected, id);
}

test("The standards seat a removable bar on flat supports or vault pegs", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeHighJump.part({
      crossbar: false, holds: "supports", height: 1.8, diameter: 0.032,
      span: 4.06, above: 0.24, baseWidth: 0.28, baseHeight: 0.05, baseLength: 0.74,
      uprightDiameter: 0.06, supportLength: 0.048, supportWidth: 0.042,
      supportThickness: 0.012,
      massKg: 22,
      colors: { upright: "#125368" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 22, "whole mass");
    const colors = Object.values(product.looks!).map((look) => look.color);
    for (const color of ["#125368"]) assert.ok(colors.includes(color), color);
    for (const side of ["left", "right"])
      for (const piece of ["Base", "Upright", "Support"])
        painted(product, side + piece, "#125368");
    readPart(part, (reader) => {
      reader.stands("bar", [0, 1.784, 0]);
    });
    readPartPieces(part, (piece) => {
      assertNear(piece("leftBase").x.size, 0.28, "leftBase x size");
      assertNear(piece("leftBase").y.size, 0.05, "leftBase y size");
      assertNear(piece("leftBase").z.size, 0.74, "leftBase z size");
      assertNear(piece("leftUpright").x.size, 0.06, "leftUpright x size");
      assertNear(piece("leftUpright").y.high, 2.04, "leftUpright y high");
      assertNear(piece("leftSupport").x.size, 0.048, "leftSupport x size");
      assertNear(piece("leftSupport").x.high, 2.03, "leftSupport x high");
      assertNear(piece("leftSupport").z.size, 0.042, "leftSupport z size");
      assertNear(piece("leftSupport").y.size, 0.012, "leftSupport y size");
      assertNear(piece("leftSupport").y.high, 1.784, "leftSupport y high");
    });
    const vault = AutoMovieArchetypeHighJump.part({
      kind: "poleVault", holds: "pegs", height: 4.4, span: 4.3, uprightSpan: 5.1,
      uprightDiameter: 0.06, armDiameter: 0.04, pegDiameter: 0.012, pegLength: 0.055,
      pegBacking: 0.042, box: true, boxLength: 1.1, boxFloor: 1.0, boxDepth: 0.28,
      boxWidth: 0.64, boxEnd: 0.16, boxTop: 0.44, plateThickness: 0.018,
      length: 4.48, endLength: 0.17, endWidth: 0.034, setback: 0.5,
      massKg: 48, barKg: 2.1, colors: { box: "#384650", end: "#bf4723" },
    });
    const planted = readPartProducts(compiler, vault);
    assert.deepEqual(planted.errors, []);
    assertNear(planted.weight!.mass, 50.1, "standards with bar");
    assert.ok(Object.values(planted.looks!).some(({ color }) => color === "#384650"));
    for (const plate of ["boxFloor", "boxStop", "leftBoxSide", "rightBoxSide"])
      painted(planted, plate, "#384650");
    for (const end of ["leftEnd", "rightEnd"])
      assert.equal(Object.entries(planted.looks!).find(([id]) => id.includes(end))?.[1].color,
        "#bf4723", end);
    readPart(vault, (reader) => reader.stands("box", [0, -0.28, -0.14]));
    readPartPieces(vault, (piece) => {
      assertNear(piece("rod").x.size, 4.14, "installed rod length");
      assertNear(piece("leftEnd").x.high, 2.24, "left tip");
      assertNear(piece("rightEnd").x.low, -2.24, "right tip");
      for (const side of ["left", "right"]) {
        const end = piece(`${side}End`);
        assertNear(end.x.size, 0.17, `${side} end length`);
        assertNear(end.z.size, 0.034, `${side} end width`);
        assertNear(end.z.low, 0.483, `${side} backing contact`);
        assertNear(piece(`${side}Peg`).z.low, 0.477, `${side} peg origin`);
      }
      assertNear(piece("leftArm").x.size, 0.43, "leftArm x size");
      assertNear(piece("leftArm").y.size, 0.04, "leftArm y size");
      assertNear(piece("leftPeg").x.size, 0.012, "leftPeg x size");
      assertNear(piece("leftPeg").z.size, 0.061, "leftPeg z size");
      assertNear(piece("leftBacking").y.size, 0.042, "leftBacking y size");
      assertNear(piece("boxFloor").x.size, 0.64, "boxFloor x size");
      assertNear(piece("boxFloor").y.low, -0.298, "boxFloor y low");
      assertNear(piece("boxStop").x.size, 0.44, "boxStop x size");
    });
    readPartPieces(vault, (_, points) => {
      const vertices = points("boxFloor");
      for (const [x, y, z] of [
        [0.08, -0.28, -0.14],
      ] as const)
        assert.ok(vertices.some(([a, b, c]) =>
          Math.abs(a - x) < 1e-6 && Math.abs(b - y) < 1e-6 && Math.abs(c - z) < 1e-6,
        ), "expected vertex " + [x, y, z].join(", "));
    }, "low");
    const bar = AutoMovieArchetypeHighJump.crossbarPart({
      length: 4, diameter: 0.032, endWidth: 0.034, endLength: 0.18, barKg: 1.9,
      colors: { bar: "#205788", end: "#ed8041" },
    });
    const loose = readPartProducts(compiler, bar);
    assert.deepEqual(loose.errors, []);
    assertNear(loose.weight!.mass, 1.9, "loose bar");
    assert.deepEqual(new Set(Object.values(loose.looks!).map(({ color }) => color)),
      new Set(["#205788", "#ed8041"]));
    painted(loose, "rod", "#205788");
    for (const end of ["leftEnd", "rightEnd"]) painted(loose, end, "#ed8041");
    readPartPieces(bar, (piece) => {
      assertNear(piece("rod").x.size, 3.64, "rod x size");
      assertNear(piece("rod").y.size, 0.032, "rod y size");
      assertNear(piece("leftEnd").x.size, 0.18, "leftEnd x size");
      assertNear(piece("leftEnd").z.size, 0.034, "leftEnd z size");
    });
  } finally {
    compiler.close();
  }
});
