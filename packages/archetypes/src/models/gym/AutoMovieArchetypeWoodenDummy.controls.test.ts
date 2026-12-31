import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeWoodenDummy } from "./AutoMovieArchetypeWoodenDummy";

test("carries mirrored arms above the sized slatted frame and knee", () => {
  const part = AutoMovieArchetypeWoodenDummy.part({
    diameter: 0.2, height: 1.4, shoulder: 1.4, upperDrop: 0.28, lowerDrop: 0.42,
    below: 0.09, armRadius: 0.028, legRadius: 0.044, tip: 0.14, arm: 0.35, play: 6,
    mount: { span: 1.6, upper: 1.5, lower: 0.8, slat: 0.08, slatDepth: 0.035, post: 0.12 },
    colors: { wood: "#124563", posts: "#224564" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      "trunk/trunk": "#124563",
      slatUpper: "#124563",
      postLeft: "#224564",
    });
    assertTriple(product.ports!.leftArm!.xyz, [0.14, 1.428, 0.45], "leftArm");
    assertTriple(product.ports!.rightArm!.xyz, [-0.14, 1.428, 0.45], "rightArm");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent) => {
    const slatUpper = extent("slatUpper");
    assertTriple([slatUpper.x.size, slatUpper.y.size, slatUpper.z.size], [1.72, 0.08, 0.035], "slatUpper");
    const slatLower = extent("slatLower");
    assertTriple([slatLower.x.size, slatLower.y.size, slatLower.z.size], [1.72, 0.08, 0.035], "slatLower");
    const postLeft = extent("postLeft");
    assertTriple([postLeft.x.size, postLeft.y.size, postLeft.z.size], [0.12, 1.54, 0.12], "postLeft");
    assertNear(slatUpper.y.low, 1.46, "upper mortise");
    assertNear(slatLower.y.low, 0.76, "lower mortise");
    assertNear(postLeft.x.low, 0.74, "post inside");
    assertNear(extent("trunk/trunk").y.low, 0.61, "below knee");
    assertNear(extent("legUpper").x.size, 0.088, "leg diameter");
    assertNear(extent("armMiddle/armMiddle").x.size, 0.056, "arm diameter");
  });
  readPart(part, (dummy) => {
    for (const angle of [-6, -3, 0, 3, 6]) {
      const [x, y, z] = dummy.port("leftArm", { armLeftSway: angle, armLeftLift: angle }).at;
      assertTriple(dummy.port("rightArm", { armRightSway: -angle, armRightLift: angle }).at,
        [-x, y, z], "reflected sway and equal lift");
    }
  });
});
