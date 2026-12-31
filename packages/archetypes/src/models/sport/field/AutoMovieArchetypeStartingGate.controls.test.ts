import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeStartingGate } from "./AutoMovieArchetypeStartingGate";

test("sizes each stall, leaf and partition and couples a limited opening", () => {
  const part = AutoMovieArchetypeStartingGate.part({
    stalls: 3, pitch: 1.1, depth: 2.8, height: 2.9, partition: 0.1, doorHeight: 1.4,
    doorFoot: 0.35, leafThickness: 0.04, swing: 75, massKg: 2250,
    colors: { door: "#124563", partition: "#224564", frame: "#324565" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 2250, "total mass");
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564", "#324565"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      door0Leaf: "#124563",
      partition2: "#224564",
      frontBeam: "#324565",
    });
    assertTriple(product.ports!.stall0!.xyz, [-1.1, 0, -1.4], "stall0");
    assertTriple(product.ports!.door0!.xyz, [-1.35, 1.05, -0.02], "door0");
    const stall1 = product.sites!.find(({ id }) => id === "stall1")?.surface;
    assert.ok(stall1?.type === "patch");
    const stall1X = stall1.outline.map(({ x }) => x);
    const stall1Z = stall1.outline.map(({ z }) => z);
    assertNear(Math.max(...stall1X) - Math.min(...stall1X), 1, "stall1 width");
    assertNear(Math.max(...stall1Z) - Math.min(...stall1Z), 2.8, "stall1 depth");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent) => {
    const frontBeam = extent("frontBeam");
    assertTriple([frontBeam.x.size, frontBeam.y.size, frontBeam.z.size], [3.4, 0.1, 0.1], "frontBeam");
    const partition2 = extent("partition2");
    assertTriple([partition2.x.size, partition2.y.size, partition2.z.size], [0.1, 1.4, 2.8], "partition2");
    const door0Leaf = extent("door0Leaf");
    assertTriple([door0Leaf.x.size, door0Leaf.y.size, door0Leaf.z.size], [0.5, 1.4, 0.04], "door0Leaf");
    assertNear(frontBeam.y.high, 2.9, "frame height");
    assertNear(door0Leaf.y.low, 0.35, "leaf above the ground");
  });
  readPart(part, (gate) => {
    for (const angle of [0, 37.5, 75]) assertNear(gate.follows("door5", "door0", angle), angle, "last leaf");
    gate.refuses({ door0: 76 }, { rear2: 76 });
  });
  refusePart(AutoMovieArchetypeStartingGate.part({ stalls: 0 }), /at least one runner|stalls/u);
});
