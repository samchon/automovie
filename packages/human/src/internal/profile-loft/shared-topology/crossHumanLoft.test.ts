import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath as M } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinNode } from "../IHumanSkinNode";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { composeHumanSkin } from "../composeHumanSkin";
import { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import { crossHumanLoft } from "./crossHumanLoft";

function cylinder(x: number, z: number, radius: number): IHumanSkinSketch {
  return {
    start: [x, -7, z], end: [x, 7, z], detail: 0.1,
    rows: [-6, -3, 0, 3, 6].map((y) => Array.from({ length: 40 }, (_, i): AutoMovieVector3Tuple => {
      const theta = Math.PI * i / 20;
      return [x + radius * M.sin(theta), y, z + radius * M.cos(theta)];
    })),
  };
}

test("the tissue crossing follows both unions and only the requested cuts", () => {
  const parts = { base: cylinder(0, 0, 10), wing: cylinder(4, 7, 5), opening: cylinder(4, 12, 3) };
  const pair = (child: string): IHumanSkinNode => ({ type: "pair", child, radius: 0 });
  const raised: IHumanSkinNode = { type: "union", radius: 0, children: ["base", pair("wing")] };
  const scan = (assembly: IHumanSkinNode) => {
    const { tree, mirror } = composeHumanSkin(assembly, parts);
    const field = AutoMovieGeometryLoftAssembly.prepareField(tree, mirror);
    const chart = new HumanQuadManifoldBuilder();
    for (const x of [4, -4]) {
      const k = chart.vertexCount;
      for (const [u, v] of [[0, 0], [0.5, 0], [0.5, 3], [0, 3]] as const)
        chart.addVertexXYZ(x + u, v, 10.5, 0, 0, 0);
      chart.addQuad(k, k + 1, k + 2, k + 3);
    }
    const names = ["base", "wing", "wing.right", "opening", "opening.right"];
    chart.contour(field, new Map(names.map((name, i) => [name, i])), (owner) => owner, false, []);
    const mesh = chart.finalize(names, [], false, false);
    assert.equal(mesh.indices.length, 12);
    return [4, -4].map((x, side) => {
      const hit = crossHumanLoft(field, [x, 0, 10.5], [0, 0, 1], 4, 1e-6);
      assert.ok(hit.resolved);
      const z = hit.point[2];
      assert.ok(Math.abs(mesh.positions[12 * side]! * 1000 - z) <= 0.01);
      assert.equal(mesh.parts[mesh.owners[4 * side]!], hit.reading.part);
      assert.ok(field([x, 0, z - 0.05]).distance < 0);
      assert.ok(field([x, 0, z + 0.05]).distance > 0);
      return z;
    });
  };
  const bare = scan("base");
  const solid = scan(raised);
  const left = scan({ type: "difference", radius: 0, children: [raised, "opening"] });
  const both = scan({ type: "difference", radius: 0, children: [raised, pair("opening")] });
  for (const i of [0, 1]) {
    assert.ok(Math.abs(bare[i]! - Math.sqrt(84)) < 0.05);
    assert.ok(Math.abs(solid[i]! - 12) < 0.05);
    assert.ok(Math.abs(left[i]! - (i === 0 ? 9 : 12)) < 0.05);
    assert.ok(Math.abs(both[i]! - 9) < 0.05);
  }
});

test("an inward wall and a root outside its support cannot certify a contour", () => {
  const plane = ([, , z]: AutoMovieVector3Tuple) => ({
    distance: z, normal: [0, 0, 1] as AutoMovieVector3Tuple,
    part: "plane", station: 0, share: 0,
  });
  assert.ok(!crossHumanLoft(plane, [0, 0, 0], [0, 0, -1], 1, 1e-6).resolved);
  const miss = crossHumanLoft(plane, [0, 0, 2], [0, 0, 1], 1, 1e-6);
  assert.ok(!miss.resolved);
  assert.equal(miss.reading.distance, 1);
});

test("an inward seed on one wall does not hide the outward wall of the same fibre", () => {
  const slot = ([, , z]: AutoMovieVector3Tuple) => ({
    distance: Math.abs(z - 0.125) - 0.125,
    normal: [0, 0, z > 0.125 ? 1 : -1] as AutoMovieVector3Tuple,
    part: "rim", station: 0, share: 0,
  });
  const hit = crossHumanLoft(slot, [0, 0, 0], [0, 0, 1], 0.5, 1e-6);
  assert.ok(hit.resolved && Math.abs(hit.point[2] - 0.25) <= 1e-6);
  assert.ok(!crossHumanLoft(slot, [0, 0, 0], [0, 0, 1], 0.2, 1e-6).resolved);
});

test("the ball web takes the crossing chart even where both digit roots share its edge", () => {
  const builder = new HumanQuadManifoldBuilder();
  const ids = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => builder.addVertex({
    pos: [x!, y!, -1], station: 0.94, share: 0.5, owner: 0, webFibre: [0, 0, 2],
  }));
  builder.addQuad(ids[0]!, ids[1]!, ids[2]!, ids[3]!);
  builder.recordPath("indextoe.web", ids);
  const field = ([, , z]: AutoMovieVector3Tuple) => ({
    distance: z, normal: [0, 0, 1] as AutoMovieVector3Tuple, part: "middletoe.right", station: 1.5, share: 0.375,
  });
  const parts = ["foot.right", "middletoe.right"];
  builder.contour(field, new Map(parts.map((name, i) => [name, i])), (i) => i, false, [], 0.0001, {
    middletoe: { ...cylinder(0, 0, 1), places: [0.7, 1, 1.4, 1.6, 2] },
  });
  const mesh = builder.finalize(parts, [], false, false);
  for (const id of ids) {
    assert.equal(mesh.positions[3 * id], 0);
    assert.equal(mesh.owners[id], 1);
    assert.equal(mesh.charts[2 * id], 1.2);
    assert.equal(mesh.charts[2 * id + 1], 0.375);
  }
});

test("the correction of a measured section reaches adjacent fibres but ends at the guard", () => {
  const builder = new HumanQuadManifoldBuilder();
  for (const [x, y] of [[0, 0], [1, 0], [1, 4], [0, 4]] as const)
    builder.addVertexXYZ(x, y, 0, 0, 0, 0);
  builder.addQuad(0, 1, 2, 3);
  builder.recordBoundary("wrist", [0, 1]);
  const field = ([, , z]: AutoMovieVector3Tuple) => ({
    distance: z - 0.1, normal: [0, 0, 1] as AutoMovieVector3Tuple, part: "arm", station: 0, share: 0,
  });
  builder.contour(field, new Map([["arm", 0]]), (i) => i, false, [], 1e-8);
  const mesh = builder.finalize(["arm"], [], false, false);
  const adjacent = [mesh.positions[6]!, mesh.positions[9]!];
  assert.equal(mesh.positions[0], 0);
  assert.equal(mesh.positions[3], 0);
  assert.ok(Math.min(...adjacent) > 0 && Math.min(...adjacent) < 0.0001);
  assert.equal(Math.max(...adjacent), 0.0001);
});
