import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../../internal/test/archetypes/assertPieceColors";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePadelCourt } from "./AutoMovieArchetypePadelCourt";

test("sizes the glazing, fence openings and dipped net independently", () => {
  const sizes = {
    length: 18, width: 9, wall: 2.8, step: 1.9, panel: 1.8, sheet: 0.014,
    fence: 3.1, endFence: 4.2, wire: 0.004, frame: 0.07, openingWidth: 2.2, openingHeight: 2.1,
    net: 0.82, netEnd: 0.9, netBand: 0.06, netBandThickness: 0.006, twine: 0.003,
    post: 0.06, postHeight: 1.04, massKg: 7500,
    colors: { glass: "#124563", steel: "#224564", net: "#324565", band: "#424566" },
  };
  const fine = { ...sizes, netMesh: 0.04, netDensity: 16, mesh: 0.08, fenceDensity: 24 };
  const part = AutoMovieArchetypePadelCourt.part(fine);
  const compiler = new AutoMovieCompiler();
  try {
    const product = readPartProducts(compiler, part);
    assert.deepEqual(product.errors, []);
    assertNear(product.weight!.mass, 7500, "total mass");
    const colors = new Set(Object.values(product.looks!).map(({ color }) => color));
    for (const color of ["#124563", "#224564", "#324565", "#424566"]) assert.ok(colors.has(color), color);
    assertPieceColors(product, {
      nearBackWall: "#124563",
      farBackWall: "#124563",
      nearLeftCornerPost: "#224564",
      leftNetPost: "#224564",
      netMeshLeft: "#324565",
      netMeshRight: "#324565",
      netBand: "#424566",
    });
    assertTriple(product.ports!.net!.xyz, [0, 0.82, 0], "net");
    assertTriple(product.ports!.end!.xyz, [0, 0, -9], "end");
    assertTriple(product.ports!.far!.xyz, [0, 0, 9], "far");
    const lightNet = readPartProducts(compiler, AutoMovieArchetypePadelCourt.part({ ...fine, netDensity: 8 }));
    const lightFence = readPartProducts(compiler, AutoMovieArchetypePadelCourt.part({ ...fine, fenceDensity: 8 }));
    for (const other of [lightNet, lightFence]) {
      assert.deepEqual(other.errors, []);
      assertNear(other.weight!.mass, 7500, "redistributed mass");
    }
    // Compare with an unchanged piece so the fixed total cancels out.
    const ratio = (masses: NonNullable<typeof product.masses>, piece: string) => {
      const mass = (name: string) => Object.entries(masses).find(([id, kg]) =>
        kg > 0 && id.includes(name) &&
        (name !== "net" || (!id.includes("netBand") && !id.includes("netMesh"))),
      )![1];
      return mass(piece) / mass("nearBackWall");
    };
    assertNear(ratio(product.masses!, "netBand") / ratio(lightNet.masses!, "netBand"), 2, "band density");
    assertNear(ratio(product.masses!, "net") / ratio(lightNet.masses!, "net"), 2, "net density");
    assertNear(ratio(product.masses!, "nearBackFence") / ratio(lightFence.masses!, "nearBackFence"), 3, "wire density");
    assertNear(ratio(product.masses!, "netBand"), ratio(lightFence.masses!, "netBand"), "independent net");
    assertNear(ratio(product.masses!, "nearBackFence"), ratio(lightNet.masses!, "nearBackFence"), "independent fence");
  } finally {
    compiler.close();
  }
  readPartPieces(part, (extent, points) => {
    const nearBackWall = extent("nearBackWall");
    assertTriple([nearBackWall.x.size, nearBackWall.y.size, nearBackWall.z.size], [9, 2.8, 0.014], "nearBackWall");
    const farBackFence = extent("farBackFence");
    assertTriple([farBackFence.x.size, farBackFence.y.size, farBackFence.z.size], [9, 1.4, 0.008], "farBackFence");
    const leftLintelFence = extent("leftLintelFence");
    assertTriple([leftLintelFence.x.size, leftLintelFence.y.size, leftLintelFence.z.size], [0.008, 1, 2.2], "leftLintelFence");
    const farLeftFence = extent("farLeftFence");
    assertTriple([farLeftFence.x.size, farLeftFence.y.size, farLeftFence.z.size], [0.008, 3.1, 4.3], "farLeftFence");
    const nearLeftCornerPost = extent("nearLeftCornerPost");
    assertTriple([nearLeftCornerPost.x.size, nearLeftCornerPost.y.size, nearLeftCornerPost.z.size], [0.07, 4.2, 0.07], "nearLeftCornerPost");
    const leftNetPost = extent("leftNetPost");
    assertTriple([leftNetPost.x.size, leftNetPost.y.size, leftNetPost.z.size], [0.06, 1.04, 0.06], "leftNetPost");
    const netBand = extent("netBand");
    assertTriple([netBand.x.size, netBand.y.size, netBand.z.size], [8.88, 0.14, 0.006], "netBand");
    assertNear(leftLintelFence.y.low, 2.1, "entrance");
    assertNear(extent("farRightLowFence").y.low, 1.9, "step");
    assertNear(extent("nearLeftHighFence").z.size, 1.8, "panel");
    assertNear(netBand.y.low, 0.76, "central hem");
    const net = points("netMeshLeft");
    const depths = net.map(([, , z]) => z);
    assert.ok(Math.abs(depths.reduce((a, b) => Math.max(a, b)) - depths.reduce((a, b) => Math.min(a, b)) - 0.003) < 1e-6);
    readPartPieces(AutoMovieArchetypePadelCourt.part({ ...fine, netMesh: 0.08 }), (coarse, fewer) => {
      assert.deepEqual(coarse("netBand"), netBand);
      assert.ok(fewer("netMeshLeft").length > 0 && fewer("netMeshRight").length > 0);
      assert.ok(fewer("netMeshLeft").length < net.length);
      assert.ok(fewer("netMeshRight").length < points("netMeshRight").length);
      assert.equal(fewer("nearBackFenceMesh").length, points("nearBackFenceMesh").length);
    });
    readPartPieces(AutoMovieArchetypePadelCourt.part({ ...fine, mesh: 0.16 }), (coarse, fewer) => {
      assert.deepEqual(coarse("nearBackWall"), nearBackWall);
      assert.ok(fewer("nearBackFenceMesh").length > 0);
      assert.ok(fewer("nearBackFenceMesh").length < points("nearBackFenceMesh").length);
      assert.equal(fewer("netMeshLeft").length, net.length);
    });
  });
});
