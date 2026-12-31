import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePogoStick } from "./AutoMovieArchetypePogoStick";

test("keeps the piston inside its bore from the ground to full compression", () => {
  const part = AutoMovieArchetypePogoStick.part({
    leg: 0.6, compression: 0.15, stemLength: 0.72, barrelDiameter: 0.06, boreDiameter: 0.036,
    shaftDiameter: 0.032, footHeight: 0.05, footDiameter: 0.07, handleWidth: 0.48,
    handleDiameter: 0.03, gripLength: 0.13, pedalLength: 0.12, pedalDepth: 0.08,
    pedalThickness: 0.024, massKg: 4,
    colors: { barrel: "#124563", grips: "#224564", shaft: "#324565", foot: "#424566" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 4, "total mass");
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564", "#324565", "#424566"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      barrel: "#124563",
      handle: "#224564",
      leftPedal: "#224564",
      shaft: "#324565",
      foot: "#424566",
    });
    assertTriple(product.ports!.leftGrip!.xyz, [0.175, 0.72, 0], "leftGrip");
    assertTriple(product.ports!.rightPedal!.xyz, [-0.09, -0.376, 0], "rightPedal");
    assertTriple(product.ports!.foot!.xyz, [0, -0.6, 0], "foot");
    const rightGrip = product.sites!.find(({ id }) => id === "rightGrip")?.surface;
    assert.ok(rightGrip?.type === "line");
    assertNear(rightGrip.points.at(-1)!.x - rightGrip.points[0]!.x, 0.13, "rightGrip length");
    assertNear(rightGrip.radius, 0.015, "rightGrip radius");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent, points) => {
    const barrel = extent("barrel");
    assertTriple([barrel.x.size, barrel.y.size, barrel.z.size], [0.06, 0.4, 0.06], "barrel");
    const shaft = extent("shaft");
    assertTriple([shaft.x.size, shaft.y.size, shaft.z.size], [0.032, 0.4, 0.032], "shaft");
    const foot = extent("foot");
    assertTriple([foot.x.size, foot.y.size, foot.z.size], [0.07, 0.05, 0.07], "foot");
    const handle = extent("handle");
    assertTriple([handle.x.size, handle.y.size, handle.z.size], [0.48, 0.03, 0.03], "handle");
    const leftPedal = extent("leftPedal");
    assertTriple([leftPedal.x.size, leftPedal.y.size, leftPedal.z.size], [0.12, 0.024, 0.08], "leftPedal");
    assert.ok(points("barrel").some(([x, , z]) => Math.abs(Math.hypot(x, z) - 0.018) < 1e-6));
    for (const tip of [0, 0.075, 0.15]) {
      const piston = extent("shaft", { tip });
      assertNear(piston.y.low, extent("foot", { tip }).y.high, "shaft on foot");
      assertNear(piston.y.high, tip - 0.15, "travel inside barrel");
    }
  });
  readPart(part, (stick) => stick.refuses({ tip: 0.151 }));
});
