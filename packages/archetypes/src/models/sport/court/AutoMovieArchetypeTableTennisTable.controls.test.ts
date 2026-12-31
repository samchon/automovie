import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeTableTennisTable } from "./AutoMovieArchetypeTableTennisTable";

test("places the net posts on clamps below the top and insets the legs", () => {
  const sizes = {
    length: 2.4, width: 1.4, height: 0.7, top: 0.032, leg: 0.043, inset: 0.15,
    net: 0.14, overhang: 0.13, netThickness: 0.003, netBand: 0.017, post: 0.012,
    clamp: 0.08, clampWidth: 0.05, clampThickness: 0.009, massKg: 116,
    colors: { top: "#124563", net: "#224564", band: "#324565", stand: "#424566" },
  };
  const fine = { ...sizes, netMesh: 0.04, netDensity: 16, twine: 0.002 };
  const part = AutoMovieArchetypeTableTennisTable.part(fine);
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 116, "total mass");
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564", "#324565", "#424566"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      top: "#124563",
      netMesh: "#224564",
      netBand: "#324565",
      "post-left": "#424566",
      "clamp-left": "#424566",
      "leg-left-near": "#424566",
    });
    assertTriple(product.ports!.top!.xyz, [0, 0.7, 0], "top");
    assertTriple(product.ports!.net!.xyz, [0, 0.84, 0], "net");
    assertTriple(product.ports!.end!.xyz, [0, 0.7, -1.2], "end");
    const top = product.sites!.find(({ id }) => id === "top")?.surface;
    assert.ok(top?.type === "patch");
    const topX = top.outline.map(({ x }) => x);
    const topZ = top.outline.map(({ z }) => z);
    assertNear(Math.max(...topX) - Math.min(...topX), 1.4, "top width");
    assertNear(Math.max(...topZ) - Math.min(...topZ), 2.4, "top depth");
    const other = readPartProducts(compiler, AutoMovieArchetypeTableTennisTable.part({ ...fine, netDensity: 8 }));
    assert.deepEqual(other.errors, []);
    assertNear(other.weight!.mass, 116, "redistributed mass");
    // Compare with an unchanged piece so the fixed total cancels out.
    const ratio = (masses: NonNullable<typeof product.masses>, piece: string) => {
      const mass = (name: string) => Object.entries(masses).find(([id, kg]) =>
        kg > 0 && id.includes(name) &&
        (name !== "net" || (!id.includes("netBand") && !id.includes("netMesh"))),
      )![1];
      return mass(piece) / mass("clamp-left");
    };
    assertNear(ratio(product.masses!, "netBand") / ratio(other.masses!, "netBand"), 2, "band density");
    assertNear(ratio(product.masses!, "net") / ratio(other.masses!, "net"), 2, "net density");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent, points) => {
    const top = extent("top");
    assertTriple([top.x.size, top.y.size, top.z.size], [1.4, 0.032, 2.4], "top");
    const netBand = extent("netBand");
    assertTriple([netBand.x.size, netBand.y.size, netBand.z.size], [1.612, 0.017, 0.003], "netBand");
    const postLeft = extent("post-left");
    assertTriple([postLeft.x.size, postLeft.y.size, postLeft.z.size], [0.024, 0.181, 0.024], "post-left");
    assertNear(postLeft.x.high, 0.83, "post overhang");
    const clampLeft = extent("clamp-left");
    assertTriple([clampLeft.x.size, clampLeft.y.size, clampLeft.z.size], [0.186, 0.009, 0.05], "clamp-left");
    const legLeftNear = extent("leg-left-near");
    assertTriple([legLeftNear.x.size, legLeftNear.y.size, legLeftNear.z.size], [0.043, 0.668, 0.043], "leg-left-near");
    assertNear(clampLeft.y.high, top.y.low, "clamp against top");
    assertNear(clampLeft.x.high, postLeft.x.low, "post beside clamp");
    assertNear(legLeftNear.x.low, 0.5285, "side inset");
    assertNear(legLeftNear.z.high, -1.0285, "end inset");
    const net = points("netMesh");
    const depths = net.map(([, , z]) => z);
    assert.ok(Math.abs(depths.reduce((a, b) => Math.max(a, b)) - depths.reduce((a, b) => Math.min(a, b)) - 0.002) < 1e-6);
    readPartPieces(AutoMovieArchetypeTableTennisTable.part({ ...fine, netMesh: 0.08 }), (coarse, fewer) => {
      assert.deepEqual(coarse("netBand"), netBand);
      assert.ok(fewer("netMesh").length > 0);
      assert.ok(fewer("netMesh").length < net.length);
    });
  });
});
