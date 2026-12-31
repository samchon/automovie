import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeSleeve } from "./AutoMovieArchetypeSleeve";
import { AutoMovieArchetypeTrapBar } from "./AutoMovieArchetypeTrapBar";

test("turns both loaded sleeves independently around the measured welded frame", () => {
  const load = (boreDiameter: number) => ({
    key: "disc", part: AutoMovieArchetypeSleeve.plate({ outerDiameter: 0.32, boreDiameter, thickness: 0.03, kg: 6 }),
  });
  const part = AutoMovieArchetypeTrapBar.part({
    colors: { frame: "#124563", sleeves: "#224564" },
    between: 1.4, flat: 0.6, spacing: 0.68, width: 0.8, handleDiameter: 0.036,
    frameKg: 18, massKg: 24, material: "aluminium", sleeve: 0.046, collar: 0.03, loadable: 0.35,
    leftPlates: [load(0.0468)], rightPlates: [load(0.0468)],
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertPieceColors(product, {
      "frame-front": "#124563",
      "handle-left": "#124563",
      "handle-right": "#124563",
      body: "#224564",
    });
    assertNear(product.weight!.mass, 36, "total mass");
    assert.ok(Object.values(product.solids!).flat().some(({ material }) => material === "aluminium"));
    const leftGrip = product.sites!.find(({ id }) => id === "leftGrip")?.surface;
    assert.ok(leftGrip?.type === "line");
    assertNear(leftGrip.points.at(-1)!.x - leftGrip.points[0]!.x, 0.72, "leftGrip length");
    assertNear(leftGrip.radius, 0.018, "leftGrip radius");
    const rightHighGrip = product.sites!.find(({ id }) => id === "rightHighGrip")?.surface;
    assert.ok(rightHighGrip?.type === "line");
    assertNear(rightHighGrip.points.at(-1)!.x - rightHighGrip.points[0]!.x, 0.72, "rightHighGrip length");
    assertNear(rightHighGrip.radius, 0.018, "rightHighGrip radius");
    const frame = Object.entries(product.masses!).filter(([id]) => id.includes("rods/"));
    assertNear(frame.reduce((sum, [, kg]) => sum + kg, 0), 18, "unloaded frame");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent) => {
    const handleLeft = extent("handle-left");
    assertTriple([handleLeft.x.size, handleLeft.y.size, handleLeft.z.size], [0.036, 0.036, 0.72], "handle-left");
    assertNear(extent("body").z.size, 0.046, "sleeve diameter");
  });
  readPart(part, (bar) => {
    for (const [mount, other, spin] of [
      ["leftSleeveMount", "rightSleeveMount", "spinLeft"],
      ["rightSleeveMount", "leftSleeveMount", "spinRight"],
    ] as const) {
      const state = { [spin]: 90 };
      assertTriple(bar.port(mount, state).along, [0, 1, 0], "quarter turn");
      assertTriple(bar.port(mount, state).at, bar.port(mount).at, "axis stays");
      assert.deepEqual(bar.port(other, state), bar.port(other));
    }
  });
  refusePart(AutoMovieArchetypeTrapBar.part({ sleeve: 0.046, leftPlates: [load(0.045)] }), /clearance/iu);
});
