import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeWristRoller } from "./AutoMovieArchetypeWristRoller";

test("winds the web from the fixed bar tangent to the rising clip", () => {
  const part = AutoMovieArchetypeWristRoller.part({
    length: 0.48, diameter: 0.046, hand: 0.14, core: 0.06, cord: 0.014,
    strap: 1.2, clip: 0.08, material: "aluminium",
    colors: { bar: "#124563", grips: "#224564" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      middle: "#124563",
      clip: "#124563",
      leftHandle: "#224564",
      rightHandle: "#224564",
    });
    assert.ok(Object.values(product.solids!).flat().some(({ material }) => material === "aluminium"));
    const leftGrip = product.sites!.find(({ id }) => id === "leftGrip")?.surface;
    assert.ok(leftGrip?.type === "line");
    assertNear(leftGrip.points.at(-1)!.x - leftGrip.points[0]!.x, 0.14, "leftGrip length");
    assertNear(leftGrip.radius, 0.023, "leftGrip radius");
    const rightGrip = product.sites!.find(({ id }) => id === "rightGrip")?.surface;
    assert.ok(rightGrip?.type === "line");
    assertNear(rightGrip.points.at(-1)!.x - rightGrip.points[0]!.x, 0.14, "rightGrip length");
    assertNear(rightGrip.radius, 0.023, "rightGrip radius");
    requireArchetypeFixture(compiler.parts.replace([AutoMovieArchetypePart.model("roller", AutoMovieArchetypePart.use(part))]));
    const reader = requireArchetypeFixture(compiler.parts.prepare("roller", {
      ports: ["load"], controls: ["turn"],
    }));
    try {
      assert.ok(reader.webs);
      for (const turn of [0, 180, 720]) {
        const { positions } = requireArchetypeFixture(reader.webs({ turn })).strap!;
        const clip = requireArchetypeFixture(reader.pose({ turn })).ports.load!.xyz;
        assertNear(clip[1], -1.28 + 0.03 * turn * Math.PI / 180, "wound length");
        for (const x of [-0.007, 0.007])
          for (const y of [0, clip[1] + 0.08])
            assert.ok(Array.from({ length: positions.length / 3 }, (_, i) => i * 3).some((i) =>
              Math.abs(positions[i]! - x) < 1e-6 && Math.abs(positions[i + 1]! - y) < 1e-6 &&
              Math.abs(positions[i + 2]! - 0.03) < 1e-6));
      }
    } finally {
      reader.close();
    }
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent) => {
    const clip = extent("clip");
    assertTriple([clip.x.size, clip.y.size, clip.z.size], [0.014, 0.08, 0.014], "clip");
    const leftHandle = extent("leftHandle");
    assertTriple([leftHandle.x.size, leftHandle.y.size, leftHandle.z.size], [0.14, 0.046, 0.046], "leftHandle");
  });
});
