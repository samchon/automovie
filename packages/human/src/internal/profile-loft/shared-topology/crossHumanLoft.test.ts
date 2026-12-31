import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinNode } from "../IHumanSkinNode";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { composeHumanSkin } from "../composeHumanSkin";
import { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import { addressHumanCutSites } from "./addressHumanCutSites";
import { prepareHumanProjection } from "./prepareHumanProjection";
import { collectHumanCutEdges } from "./collectHumanCutEdges";
import { crossHumanLoft } from "./crossHumanLoft";
import { projectHumanSection } from "./projectHumanSection";
import { readHumanJoinWall } from "./readHumanJoinWall";

function cylinder(x: number, z: number, radius: number): IHumanSkinSketch {
  return {
    start: [x, -7, z], end: [x, 7, z], detail: 0.1,
    rows: [-6, -3, 0, 3, 6].map((y) => Array.from({ length: 40 }, (_, i): AutoMovieVector3Tuple => {
      const theta = Math.PI * i / 20;
      return [x + radius * AutoMovieGeometryMath.sin(theta), y, z + radius * AutoMovieGeometryMath.cos(theta)];
    })),
  };
}

test("an unlabelled cut follows the ordered operation and the final winding", () => {
  const parts = { stock: cylinder(0, 0, 8), tool: cylinder(0, 0, 2) };
  const { tree } = composeHumanSkin({ type: "difference", radius: 0, children: ["stock", "tool"] }, parts);
  const field = ([, , z]: AutoMovieVector3Tuple) => ({
    distance: z, normal: [0, 0, 1] as AutoMovieVector3Tuple, part: "tool", station: 0, share: 0,
  });
  const read = (ambiguous: boolean) => crossHumanLoft(field, [0, 0, 0], [0, 0, 1], 1, 1e-6, {
    ambiguous, boundaries: [{ t: 0, exit: true, cut: true, part: "tool" }],
  });
  assert.equal(read(false).cut, true);
  assert.equal(read(true).cut, undefined);
  const sides = Int32Array.of(2, 2, 2, -1);
  const ids = Uint32Array.of(0, 1, 2, 1, 0, 3);
  const edges = (indices: Uint32Array) => collectHumanCutEdges(tree, ["stock", "tool"], sides, indices);
  assert.deepEqual(edges(ids), [{
    owner: 1, occurrence: { stock: [0], cutter: [1] }, edges: Int32Array.of(0, 1),
  }]);
  const direct = { owners: Int32Array.of(1, 1, 1, 0) };
  assert.deepEqual(collectHumanCutEdges(tree, ["stock", "tool"], direct, ids), edges(ids));
  const protectedStock = composeHumanSkin({
    type: "difference", radius: 0,
    children: [{ type: "union", radius: 0, children: ["stock", "tool"] }, "tool"],
  }, parts);
  assert.deepEqual(collectHumanCutEdges(protectedStock.tree, ["stock", "tool"], direct, ids), []);
  assert.deepEqual(edges(ids.slice().reverse())[0]!.edges, Int32Array.of(1, 0));
  assert.deepEqual(edges(Uint32Array.of(0, 1, 2, 0, 1, 3)), []);
  const twice = composeHumanSkin({ type: "difference", radius: 0, children: ["stock", "tool", "tool"] }, parts);
  assert.equal(collectHumanCutEdges(twice.tree, ["stock", "tool"], sides, ids)[0]!.occurrence, null);
  sides[3] = 0;
  assert.deepEqual(edges(ids), []);
});

test("a repeated bore keeps the stock it actually cuts on both sides", () => {
  const parts = { distant: cylinder(6, 0, 3), host: cylinder(17, 0, 5), bore: cylinder(17, 0, 2) };
  const branch = (stock: string): IHumanSkinNode => ({
    type: "pair", radius: 0,
    child: { type: "difference", radius: 0, children: [stock, "bore"] },
  });
  const { tree, mirror } = composeHumanSkin({
    type: "union", radius: 0, children: [branch("distant"), branch("host")],
  }, parts);
  const sites = addressHumanCutSites(tree);
  const field = prepareHumanProjection(sites, mirror);
  for (const side of [0, 1]) {
    const sign = side ? -1 : 1;
    const start: AutoMovieVector3Tuple = [19.1 * sign, 0.4, 0.3];
    const axis: AutoMovieVector3Tuple = [-sign, 0, 0];
    const hit = crossHumanLoft(field, start, axis, 1, 1e-6, field.project(start, axis));
    const name = side ? "bore.right" : "bore";
    assert.equal(hit.reading.part, name);
    assert.ok(hit.cut && hit.placement);
    const site = { stock: [1, side, 0], cutter: [1, side, 1] };
    assert.deepEqual(sites.occurrences.get(hit.placement), site);
    assert.deepEqual(sites.occurrences.get(sites.twins.get(hit.placement)!)?.cutter, [1, 1 - side, 1]);
    const rows = new Map([[0, hit.placement], [1, hit.placement], [2, hit.placement]]);
    const edges = () => collectHumanCutEdges(tree, ["host", name], Int32Array.of(2, 2, 2, -1),
      Uint32Array.of(0, 1, 2, 1, 0, 3), sites, rows);
    assert.deepEqual(edges(), [{ owner: 1, occurrence: site, edges: Int32Array.of(0, 1) }]);
    rows.delete(2);
    assert.equal(edges()[0]!.occurrence, null);
  }
});

test("a singular section needs the same cutter occurrence on both incident lines", () => {
  const read = (opposite?: string) => projectHumanSection(([x, y]) => {
    if (x === 0 && y === 0) return { ambiguous: true, boundaries: [] };
    const placement = x + y < 0 ? "#0/1" : opposite;
    return { ambiguous: false, boundaries: [
      { part: "bore", cut: true, exit: true, t: -1, ...(placement && { placement }) },
    ] };
  }, [0, 0, 0], [0, 0, 1], 2, 1e-6);
  assert.equal(read("#0/1").continuation, 1e-6);
  assert.deepEqual([read("#1/1"), read()], [
    { ambiguous: true, boundaries: [] }, { ambiguous: true, boundaries: [] },
  ]);
});

test("a corrected cavity wall stays on the nominated occurrence of its cutter", () => {
  const read = (wall?: string, landing?: string) => {
    const field = Object.assign(([, , z]: AutoMovieVector3Tuple) => ({
      distance: z + 1, normal: [0, 0, 1] as AutoMovieVector3Tuple, part: "bore", station: 0, share: 0,
      ...(landing && { placement: landing }),
    }), {
      clear: () => undefined,
      project: () => ({ ambiguous: false, boundaries: [
        { part: "bore", cut: true, exit: true, t: -1, ...(wall && { placement: wall }) },
      ] }),
    });
    return readHumanJoinWall({ field, accuracyMm: 1e-6, notes: [] }, [0, 0, 0], [0, 0, -2], "bore")?.point;
  };
  assert.deepEqual(read(), [0, 0, -1]);
  assert.deepEqual(read("#0/1", "#0/1"), [0, 0, -1]);
  assert.deepEqual([read("#0/1", "#1/1"), read("#0/1"), read(undefined, "#1/1")],
    [undefined, undefined, undefined]);
});

test("a rounded landing cannot inherit the cut or stock label of another use of the same sketch", () => {
  const read = (wall?: string, landing?: string) => {
    const field = ([, , z]: AutoMovieVector3Tuple) => ({
      part: "ear", normal: [0, 0, 1] as AutoMovieVector3Tuple, station: 0, share: 0,
      distance: z - 0.25, ...(landing && { placement: landing }),
    });
    const boundary = { part: "ear", t: 0, cut: wall !== undefined, exit: true, ...(wall && { placement: wall }) };
    const hit = crossHumanLoft(field, [0, 0, 0], [0, 0, 1], 1, 1e-6, { ambiguous: false, boundaries: [boundary] });
    assert.ok(hit.resolved);
    assert.deepEqual(hit.point, [0, 0, 0.25]);
    return [hit.cut, hit.placement];
  };
  assert.deepEqual(read(), [false, undefined]);
  assert.deepEqual(read("#1", "#1"), [true, "#1"]);
  assert.deepEqual([read("#1", "#2"), read("#1"), read(undefined, "#1")],
    [[undefined, undefined], [undefined, undefined], [undefined, undefined]]);
});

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
    chart.contour(field, new Map(names.map((name, i) => [name, i])), (owner) => owner, false, [],
      undefined, parts, { tree, seamVertices: new Set() });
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
  const origin: AutoMovieVector3Tuple = [0, 0, 2];
  const distances: number[] = [];
  const miss = crossHumanLoft((point) => {
    const hit = plane(point);
    distances.push(hit.distance);
    return hit;
  }, origin, [0, 0, 1], 1, 1e-6);
  assert.ok(!miss.resolved);
  // At the end of the permitted search the wall is still one unit
  // away. The refused guide keeps its original point and its reading.
  assert.equal(Math.min(...distances), 1);
  assert.deepEqual(miss.point, origin);
  assert.deepEqual(miss.reading, plane(origin));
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
  builder.recordPath("indextoe.web.right", ids);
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
  const section = (height: number) => {
    const builder = new HumanQuadManifoldBuilder();
    for (const [x, y] of [[0, 0], [1, 0], [1, 4], [0, height]] as const)
      builder.addVertexXYZ(x, y, 0, 0, 0, 0);
    builder.addQuad(0, 1, 2, 3);
    builder.recordBoundary("wrist", [0, 1]);
    const field = ([, , z]: AutoMovieVector3Tuple) => ({
      distance: z - 0.1, normal: [0, 0, 1] as AutoMovieVector3Tuple, part: "arm", station: 0, share: 0,
    });
    builder.contour(field, new Map([["arm", 0]]), (i) => i, false, [], 1e-8);
    const mesh = builder.finalize(["arm"], [], false, false);
    assert.equal(mesh.positions[0], 0);
    assert.equal(mesh.positions[3], 0);
    return [mesh.positions[6]!, mesh.positions[9]!] as const;
  };
  // The unsplit cell has the same diagonal reach at both wrist sites.
  // Each opposite edge is inside the guard on a rectangular drawing.
  const [a, b] = section(4);
  assert.ok(a > 0 && a < 0.0001);
  assert.equal(a, b);
  // Raise just one corner to the farthest distance from its wrist site.
  const [inside, guard] = section(Math.sqrt(1 + 4 * 4));
  assert.ok(inside > 0 && inside < 0.0001);
  assert.equal(guard, 0.0001);
});
