import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../internal/test/archetypes/assertPieceColors";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeSleeve } from "./AutoMovieArchetypeSleeve";
import { AutoMovieArchetypeWeightPlate } from "./AutoMovieArchetypeWeightPlate";

test("passes a custom fit through the grip plate and rejects unmatched bores", () => {
  const fit = { fitSpec: "training", clearance: [0.0002, 0.0006] } as const;
  const part = AutoMovieArchetypeWeightPlate.part({
    color: "#124563",
    ...fit, bore: 0.0408, sleeveDiameter: 0.04, diameter: 0.4, thickness: 0.032,
    material: "iron", massKg: 8, openings: { inner: 0.09, outer: 0.16, span: 60, rise: 10 },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertPieceColors(product, {
      hub: "#124563",
      rim: "#124563",
      webLower: "#124563",
      webUpper: "#124563",
    });
    assertNear(product.weight!.mass, 8, "total mass");
    assert.ok(Object.values(product.solids!).flat().some(({ material }) => material === "iron"));
    const frontFace = product.sites!.find(({ id }) => id === "frontFace")?.surface;
    assert.ok(frontFace?.type === "patch");
    const frontFaceX = frontFace.outline.map(({ x }) => x);
    const frontFaceZ = frontFace.outline.map(({ z }) => z);
    assertNear(Math.max(...frontFaceX) - Math.min(...frontFaceX), 0.4, "frontFace width");
    assertNear(Math.max(...frontFaceZ) - Math.min(...frontFaceZ), 0.4, "frontFace depth");
    const backFace = product.sites!.find(({ id }) => id === "backFace")?.surface;
    assert.ok(backFace?.type === "patch");
    const backFaceX = backFace.outline.map(({ x }) => x);
    const backFaceZ = backFace.outline.map(({ z }) => z);
    assertNear(Math.max(...backFaceX) - Math.min(...backFaceX), 0.4, "backFace width");
    assertNear(Math.max(...backFaceZ) - Math.min(...backFaceZ), 0.4, "backFace depth");
    const leftMouth = product.sites!.find(({ id }) => id === "leftMouth")?.surface;
    assert.ok(leftMouth?.type === "patch");
    const leftMouthX = leftMouth.outline.map(({ x }) => x);
    const leftMouthZ = leftMouth.outline.map(({ z }) => z);
    assertNear(Math.max(...leftMouthX) - Math.min(...leftMouthX), 0.18, "leftMouth width");
    assertNear(Math.max(...leftMouthZ) - Math.min(...leftMouthZ), 0.032, "leftMouth depth");
    const rightMouth = product.sites!.find(({ id }) => id === "rightMouth")?.surface;
    assert.ok(rightMouth?.type === "patch");
    const rightMouthX = rightMouth.outline.map(({ x }) => x);
    const rightMouthZ = rightMouth.outline.map(({ z }) => z);
    assertNear(Math.max(...rightMouthX) - Math.min(...rightMouthX), 0.18, "rightMouth width");
    assertNear(Math.max(...rightMouthZ) - Math.min(...rightMouthZ), 0.032, "rightMouth depth");
  } finally {
    compiler.close();
  }
  const mount = (bore: number, fitSpec = "training") => AutoMovieArchetypeSleeve.create({
    ...fit, length: 0.32, diameter: 0.04, collarWidth: 0.025, kg: 2,
    plates: [
      { key: "grip", part, port: "bore" },
      { key: "outer", port: "bore", part: AutoMovieArchetypeWeightPlate.part({
        ...fit, fitSpec, bore, thickness: 0.02, sleeveDiameter: 0.04, massKg: 3,
      }) },
    ],
  });
  readPart(mount(0.0408), (loaded) => {
    assertNear(loaded.weigh().mass, 13, "sleeve and both plates");
    loaded.stands("mount", [0, 0.077, 0]);
  });
  refusePart(mount(0.039), /clearance/iu);
  refusePart(mount(0.042), /clearance/iu);
  refusePart(mount(0.0408, "other"), /other/u);
});
