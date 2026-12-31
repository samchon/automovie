import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeBench } from "./AutoMovieArchetypeBench";

test("The seat starts at the front edge and the adjustable pads share weight by length", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = AutoMovieArchetypeBench.part({
      length: 1.4, width: 0.34, height: 0.48, seat: 0.32, pad: 0.06, leg: 0.028,
      inset: 0.18, padMaterial: "fabric", frameMaterial: "aluminium",
      massKg: 33,
    });
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 33, "whole mass");
    assert.ok(Object.entries(product.solids!).some(([name, pieces]) =>
      name.includes("pad") && pieces.some(({ material }) => material === "fabric"),
    ));
    assert.ok(Object.entries(product.solids!).some(([name, pieces]) =>
      name.includes("leftFrontLeg") && pieces.some(({ material }) => material === "aluminium"),
    ));
    readPartPieces(part, (piece) => {
      assertNear(piece("pad").y.size, 0.06, "pad y size");
      assertNear(piece("leftFrontLeg").x.size, 0.056, "leftFrontLeg x size");
      assertNear(piece("leftFrontLeg").y.size, 0.42, "leftFrontLeg y size");
      assertNear(piece("leftFrontLeg").z.high, 0.548, "leftFrontLeg z high");
      assertNear(piece("rightRearLeg").z.low, -0.548, "rightRearLeg z low");
    });
    const seat = product.sites!.find(({ id }) => id === "seat")?.surface;
    assert.ok(seat?.type === "patch");
    const depths = seat.outline.map(({ z }) => z);
    assertNear(Math.max(...depths) - Math.min(...depths), 0.32, "seat depth");
    const { mass, padMass, ...sizes } = GYM_INPUTS.adjustableBench;
    const adjustable = readPartProducts(compiler, AutoMovieArchetypeBench.part({
      ...sizes, massKg: mass, padKg: padMass + 4.5, padMaterial: "fabric", frameMaterial: "aluminium",
    }));
    assert.deepEqual(adjustable.errors, []);
    assertNear(adjustable.weight!.mass, 52, "bench with both pads");
    for (const [pad, kg] of [["back-pad", 10.6], ["seat-pad", 2.9]] as const) {
      const entry = Object.entries(adjustable.masses!).find(([id]) => id.includes(pad));
      assertNear(entry![1], kg, pad);
    }
  } finally {
    compiler.close();
  }
});
