import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeExerciseBike } from "./AutoMovieArchetypeExerciseBike";

test("The saddle and foot contacts sit above a base carrying two flywheel stays", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeExerciseBike.part({
      length: 1.26, width: 0.62, baseHeight: 0.075, bracket: 0.33, reach: 0.48,
      saddleDepth: 0.28, saddleWidth: 0.19, pedalWidth: 0.1, pedalDepth: 0.085,
      flywheel: { diameter: 0.42, thickness: 0.07, ahead: 0.44, ratio: 3.5, mass: 12, stay: 0.016 },
      massKg: 57,
      colors: { base: "#125368", frame: "#235391", flywheel: "#345414", saddle: "#455437", alloy: "#565460", handlebar: "#675483", pedals: "#785506" },
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 57, "whole mass");
    for (const [member, color] of [
      ["frame/base", "#125368"],
      ["stayLeft", "#235391"],
      ["stayRight", "#235391"],
      ["flywheel/flywheel", "#345414"],
      ["frame/saddle", "#455437"],
      ["crankLeft", "#565460"],
      ["crankRight", "#565460"],
      ["frame/handlebar", "#675483"],
      ["pedal-left/pedal", "#785506"],
      ["pedal-right/pedal", "#785506"],
    ] as const) {
      const pieces = Object.entries(product.looks!).filter(([id]) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const [id, look] of pieces) assert.equal(look.color, color, id);
    }
    const seat = product.sites!.find(({ id }) => id === "seat")?.surface;
    assert.ok(seat?.type === "patch");
    assert.equal(seat.outline.length, 4);
    for (const { x, z } of seat.outline) {
      assertNear(Math.abs(x), 0.095, "seat half width");
      assertNear(Math.abs(z), 0.14, "seat half depth");
    }
    const leftPedal = product.sites!.find(({ id }) => id === "leftPedal")?.surface;
    assert.ok(leftPedal?.type === "patch");
    assert.equal(leftPedal.outline.length, 4);
    for (const { x, z } of leftPedal.outline) {
      assertNear(Math.abs(x), 0.05, "leftPedal half width");
      assertNear(Math.abs(z), 0.0425, "leftPedal half depth");
    }
    const rightPedal = product.sites!.find(({ id }) => id === "rightPedal")?.surface;
    assert.ok(rightPedal?.type === "patch");
    assert.equal(rightPedal.outline.length, 4);
    for (const { x, z } of rightPedal.outline) {
      assertNear(Math.abs(x), 0.05, "rightPedal half width");
      assertNear(Math.abs(z), 0.0425, "rightPedal half depth");
    }
    readPartPieces(part, (piece) => {
      assertNear(piece("base").x.size, 0.62, "base x size");
      assertNear(piece("base").z.size, 1.26, "base z size");
      assertNear(piece("base").y.size, 0.075, "base y size");
      assertNear(piece("flywheel").y.size, 0.42, "flywheel y size");
      assertNear(piece("flywheel").z.high, 0.65, "flywheel z high");
      assertNear(piece("flywheelAxle").x.size, 0.134, "flywheelAxle x size");
      assertNear(piece("stayLeft").x.low, 0.051, "stayLeft x low");
      assertNear(piece("stayRight").x.high, -0.051, "stayRight x high");
      assertNear(piece("stayLeft").z.size, 0.48, "stayLeft z size");
      assertNear(piece("stayLeft").y.size, 0.032, "stayLeft y size");
    });
    const wheel = Object.entries(product.masses!).find(([id, kg]) => id.includes("flywheel") && kg === 12);
    assert.ok(wheel);
    readPartPieces(part, (piece) => {
      assertNear(piece(wheel[0]).x.size, 0.07, "flywheel thickness");
    });
  } finally {
    compiler.close();
  }
});
