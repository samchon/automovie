import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeStartingBlock } from "./AutoMovieArchetypeStartingBlock";

test("spaces the spikes and limits the two clamps on a shortened rail", () => {
  const part = AutoMovieArchetypeStartingBlock.part({
    rail: 0.08, railHeight: 0.04, railLength: 0.8, spikes: 4, spikeLength: 0.018,
    spikeDiameter: 0.006, clampLength: 0.08, clampHeight: 0.042, plateWidth: 0.14,
    plateHeight: 0.18, plateThickness: 0.016, coverThickness: 0.008,
    angle: 30, rearAngle: 30, setback: 0.12, spacing: 0.28, massKg: 6.1,
    colors: { rail: "#124563", fitting: "#224564", plate: "#324565", cover: "#424566" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 6.1, "total mass");
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564", "#324565", "#424566"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      rail: "#124563",
      spike0: "#224564",
      "frontClamp/clamp": "#224564",
      "frontClamp/plate": "#324565",
      "frontClamp/cover": "#424566",
    });
    const front = product.sites!.find(({ id }) => id === "front")?.surface;
    assert.ok(front?.type === "patch");
    const frontX = front.outline.map(({ x }) => x);
    const frontZ = front.outline.map(({ z }) => z);
    assertNear(Math.max(...frontX) - Math.min(...frontX), 0.14, "front width");
    assertNear(Math.max(...frontZ) - Math.min(...frontZ), 0.18, "front depth");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent) => {
    const rail = extent("rail");
    assertTriple([rail.x.size, rail.y.size, rail.z.size], [0.08, 0.04, 0.8], "rail");
    const spike0 = extent("spike0");
    assertTriple([spike0.x.size, spike0.y.size, spike0.z.size], [0.006, 0.018, 0.006], "spike0");
    assertNear(extent("spike3").z.low, -0.703, "last pin");
    assert.throws(() => extent("spike4"), /no solid/u);
    const clamp = extent("frontClamp/clamp");
    assertNear(clamp.z.size, 0.08, "clamp length");
    assertNear(clamp.y.size, 0.042, "clamp height");
    for (const [name, depth] of [["plate", 0.016], ["cover", 0.008]] as const) {
      const face = extent("frontClamp/" + name);
      assertNear(face.z.size, 0.09 + depth * Math.cos(Math.PI / 6), name);
    }
  });
  readPart(part, (block) => {
    block.shifts("front", { frontSlide: 0.12 }, [0, 0, 0.12]);
    block.shifts("rear", { rearSlide: -0.32 }, [0, 0, -0.32]);
    block.refuses({ frontSlide: -0.101 }, { rearSlide: -0.321 });
  });
});
