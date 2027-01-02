import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeStillRings } from "./AutoMovieArchetypeStillRings";

test("sizes the braced frame and weighs each member of both suspensions", () => {
  const part = AutoMovieArchetypeStillRings.part({
    innerHeight: 2, suspension: 2.6, spacing: 0.6, diameter: 0.032, opening: 0.2,
    strapLength: 0.55, strapWidth: 0.043, strapThickness: 0.005, cable: 0.012,
    beamLength: 3, beamHeight: 0.16, beamDepth: 0.14, post: 0.12,
    footWidth: 0.24, footHeight: 0.1, footDepth: 2, brace: 0.05, braceReach: 0.8,
    braceHeight: 1.6, guySpan: 5, guyDepth: 4, guyDiameter: 0.016,
    ringKg: 0.42, strapKg: 0.18, cableKg: 0.36, massKg: 130,
    colors: { frame: "#124563", feet: "#224564", cables: "#324565", straps: "#424566", rings: "#524567", guys: "#624568" },
  });
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 130, "total mass");
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564", "#324565", "#424566", "#524567", "#624568"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      beam: "#124563",
      leftPost: "#124563",
      rightPost: "#124563",
      leftFoot: "#224564",
      rightFoot: "#224564",
      "leftRing/cable": "#324565",
      "rightRing/cable": "#324565",
      "leftRing/strap": "#424566",
      "rightRing/strap": "#424566",
      "leftRing/ring": "#524567",
      "rightRing/ring": "#524567",
      leftFrontGuy: "#624568",
      rightBackGuy: "#624568",
    });
    assertTriple(product.ports!.leftGrip!.xyz, [0.3, 1.984, 0], "leftGrip");
    assertTriple(product.ports!.rightGrip!.xyz, [-0.3, 1.984, 0], "rightGrip");
    const leftGrip = product.sites!.find(({ id }) => id === "leftGrip")?.surface;
    assert.ok(leftGrip?.type === "line");
    assertNear(leftGrip.points.at(-1)!.x - leftGrip.points[0]!.x, 2 * 0.116 * Math.tan(Math.PI / 12), "leftGrip length");
    assertNear(leftGrip.radius, 0.016, "leftGrip radius");
    for (const side of ["leftRing/", "rightRing/"])
      for (const [member, kg] of [["strap", 0.18], ["cable", 0.36], ["ring", 0.42]] as const) {
        const mass = Object.entries(product.masses!)
          .filter(([id]) => id.includes(side + member))
          .reduce((sum, [, value]) => sum + value, 0);
        assertNear(mass, kg, side + member);
      }
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent, points) => {
    const beam = extent("beam");
    assertTriple([beam.x.size, beam.y.size, beam.z.size], [3, 0.16, 0.14], "beam");
    const leftPost = extent("leftPost");
    assertTriple([leftPost.x.size, leftPost.y.size, leftPost.z.size], [0.12, 4.5, 0.12], "leftPost");
    const rightFoot = extent("rightFoot");
    assertTriple([rightFoot.x.size, rightFoot.y.size, rightFoot.z.size], [0.24, 0.1, 2], "rightFoot");
    assertNear(extent("leftFrontBrace").x.size, 0.05, "brace diameter");
    const strap = extent("rightRing/strap");
    assertTriple([strap.x.size, strap.y.size, strap.z.size], [0.043, 0.55, 0.005], "strap");
    const cable = extent("rightRing/cable");
    assertTriple([cable.x.size, cable.y.size, cable.z.size], [0.012, 1.818, 0.012], "cable");
    assertNear(cable.y.high, beam.y.low, "beam suspension");
    assertNear(cable.y.low, strap.y.high, "strap suspension");
    // Check the radius of each end section around its stated attachment.
    for (const [name, a, b, radius] of [
      ["leftFrontBrace", [1.44, 0.1, 0.8], [1.44, 1.7, 0], 0.025],
      ["rightBackGuy", [-2.5, 0.008, -2], [-1.5, 4.752, 0], 0.008],
    ] as const)
      for (const [x, y, z] of [a, b]) {
        const end = points(name).filter(([u, v, w]) => Math.abs(Math.hypot(u - x, v - y, w - z) - radius) < 1e-6);
        assert.ok(end.length >= 3, name);
      }
  });
});
