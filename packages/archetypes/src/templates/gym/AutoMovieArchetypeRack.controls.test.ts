import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeRack } from "./AutoMovieArchetypeRack";

test("bores each pin position and reaches the hook and safety edges", () => {
  const part = AutoMovieArchetypeRack.part({
    height: 1.9, width: 1.2, post: 0.08, front: 0.6, rear: 0.4, hook: 0.12, lip: 0.024,
    barDiameter: 0.03, hole: 0.018, pins: 4, lowest: 1, pitch: 0.1, pin: 2,
    safety: { height: 0.8, reach: 0.55, thickness: 0.054 },
    colors: { frame: "#124563", metal: "#224564" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      "upright-left": "#124563",
      "upright-right": "#124563",
      "hook-left": "#224564",
      "safety-right": "#224564",
    });
    assertTriple(product.ports!.rest!.xyz, [0, 1.2, -0.1], "rest");
    assertTriple(product.ports!.safety!.xyz, [0, 0.8, -0.315], "safety");
    const rest = product.sites!.find(({ id }) => id === "rest")?.surface;
    assert.ok(rest?.type === "patch");
    const restX = rest.outline.map(({ x }) => x);
    const restZ = rest.outline.map(({ z }) => z);
    assertNear(Math.max(...restX) - Math.min(...restX), 1.2, "rest width");
    assertNear(Math.max(...restZ) - Math.min(...restZ), 0.12, "rest depth");
    const safety = product.sites!.find(({ id }) => id === "safety")?.surface;
    assert.ok(safety?.type === "patch");
    const safetyX = safety.outline.map(({ x }) => x);
    const safetyZ = safety.outline.map(({ z }) => z);
    assertNear(Math.max(...safetyX) - Math.min(...safetyX), 1.2, "safety width");
    assertNear(Math.max(...safetyZ) - Math.min(...safetyZ), 0.55, "safety depth");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent, points) => {
    const uprightLeft = extent("upright-left");
    assertTriple([uprightLeft.x.size, uprightLeft.y.size, uprightLeft.z.size], [0.08, 1.9, 0.08], "upright-left");
    const footFrontRight = extent("foot-front-right");
    assertTriple([footFrontRight.x.size, footFrontRight.y.size, footFrontRight.z.size], [0.08, 0.08, 0.6], "foot-front-right");
    const footRearLeft = extent("foot-rear-left");
    assertTriple([footRearLeft.x.size, footRearLeft.y.size, footRearLeft.z.size], [0.08, 0.08, 0.4], "foot-rear-left");
    const hookLeft = extent("hook-left");
    assertTriple([hookLeft.x.size, hookLeft.y.size, hookLeft.z.size], [0.08, 0.024, 0.12], "hook-left");
    const safetyRight = extent("safety-right");
    assertTriple([safetyRight.x.size, safetyRight.y.size, safetyRight.z.size], [0.08, 0.054, 0.55], "safety-right");
    assertNear(uprightLeft.x.low, 0.56, "clear width");
    assertNear(hookLeft.y.high, 1.185, "seat below bar axis");
    for (const y of [0.973, 1.073, 1.173, 1.273])
      for (const z of [-0.04, 0.04])
        assert.ok(points("upright-left").some(([x, h, d]) =>
          Math.abs(d - z) < 1e-6 && Math.abs(Math.hypot(x - 0.6, h - y) - 0.009) < 1e-6));
  });
});
