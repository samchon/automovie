import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSurfaceNet } from "../profile-loft/IHumanSurfaceNet";
import { pruneHumanSkinMeshVertices } from "../skin-charts/pruneHumanSkinMeshVertices";
import { splitHumanSkinMesh } from "../skin-charts/splitHumanSkinMesh";
import { humanSkinPhysicalRows } from "../skin-rig/humanSkinPhysicalRows";
import { indexHumanEdgeIntervals } from "./indexHumanEdgeIntervals";
import { indexHumanRims } from "./indexHumanRims";
import { resolveHumanRim } from "./resolveHumanRim";

const net: IHumanSurfaceNet = {
  rims: {
    lip: [Int32Array.of(0, 1, 2), Int32Array.of(0, 3, 2)],
    "lid.back": [Int32Array.of(8, 9), Int32Array.of(10, 11)],
  },
  splits: [Int32Array.of(1, 4, 0), Int32Array.of(4, 5, 0), Int32Array.of(2, 6, 7, 3)],
};

test("a directed child keeps its first physical parent even after a common knot is promoted", () => {
  const read = indexHumanEdgeIntervals({
    rims: { lip: [Int32Array.of(0, 4, 1, 2), Int32Array.of(0, 8, 3, 2)] },
    splits: [Int32Array.of(1, 4, 0), Int32Array.of(0, 8, 3), Int32Array.of(0, 5, 4)],
  });
  assert.deepEqual(read(0, 5), { parent: [1, 0], from: 1, to: 0.75 });
  assert.deepEqual(read(5, 0), { parent: [1, 0], from: 0.75, to: 1 });
  assert.deepEqual(read(3, 8), { parent: [0, 3], from: 1, to: 0.5 });
  assert.equal(read(0, 4), null);
  assert.equal(read(4, 8), undefined);
  const conflict = indexHumanEdgeIntervals({
    rims: {}, splits: [...net.splits, Int32Array.of(0, 9, 1)],
  });
  assert.equal(conflict(0, 5), null);
  assert.equal(conflict(1, 9), null);

  // The later path recreates child 4 -> 0, after its own split.
  // Neither earlier grandchild may retain a spurious parent interval.
  const competing = indexHumanEdgeIntervals({
    rims: {}, splits: [Int32Array.of(1, 4, 0), Int32Array.of(4, 5, 0), Int32Array.of(0, 4, 7)],
  });
  assert.equal(competing(0, 5), null);
  assert.equal(competing(5, 4), null);
  assert.deepEqual(competing(1, 4), { parent: [1, 0], from: 0, to: 0.5 });
  assert.deepEqual(competing(4, 7), { parent: [0, 7], from: 0.5, to: 1 });
});

test("a rounded subdivision cannot give a child the same address at both ends", () => {
  const splits = [Int32Array.of(0, 2, 1)];
  for (let row = 3; row <= 54; ++row) splits.push(Int32Array.of(row - 1, row, 1));
  const before = indexHumanEdgeIntervals({ rims: {}, splits });
  const last = 1 - Number.EPSILON / 2;
  assert.deepEqual(before(54, 1), { parent: [0, 1], from: last, to: 1 });
  // There is no binary64 number strictly between last and one.
  splits.push(Int32Array.of(54, 55, 1));
  const after = indexHumanEdgeIntervals({ rims: {}, splits });
  assert.equal(after(55, 1), null);
  assert.equal(after(1, 55), null);
  splits.push(Int32Array.of(1, 56, 55));
  const child = indexHumanEdgeIntervals({ rims: {}, splits });
  assert.equal(child(1, 56), null);
  assert.equal(child(56, 55), null);
  assert.deepEqual(child(2, 0), { parent: [0, 1], from: 0.5, to: 0 });
});

test("composes reversed unequal child intervals and retains both commissure addresses", () => {
  const lip = resolveHumanRim(net, "lip", 12);
  assert.deepEqual(lip?.upper, [0, 5, 4, 1, 2]);
  assert.deepEqual(lip?.lower, [0, 3, 7, 6, 2]);
  const rows = indexHumanRims(net, 12);
  assert.deepEqual(rows.get(5), [{
    name: "lip", wall: "upper", edge: [0, 1], opposite: [0, 3], fraction: 0.25,
  }]);
  assert.equal(rows.get(6)![0]!.fraction, 2 / 3);
  assert.deepEqual(rows.get(0)!.map(({ wall }) => wall), ["upper", "lower"]);
  assert.deepEqual(rows.get(8)![0]!.opposite, [10, 11]);
  assert.equal(rows.get(8)!.length, 1);
  assert.equal(resolveHumanRim({ ...net, splits: [...net.splits, Int32Array.of(0, 7, 1)] }, "lip", 12), null);
  assert.equal(resolveHumanRim({ ...net, splits: [Int32Array.of(1, 3, 0)] }, "lip", 12), null);
});

test("a split away from named rims keeps its source identity across overlapping runs", () => {
  const sources = [{ domain: "wall", id: 10, count: 3 }, { domain: "wall", id: 11 }];
  const publish = () => humanSkinPhysicalRows({
    bodyMesh: {
      positions: new Float32Array(9), normals: null, indices: [0, 1, 2], uvs: null, skin: null,
      physicalVertices: { sources, vertices: [0, 1, 3] },
    },
    eyeMeshes: [], mouthMeshes: [], revision: "subdivision",
    surfaceNet: { rims: {}, splits: [Int32Array.of(0, 1, 2)] },
  }, (_, table) => assert.deepEqual(table.vertices, [0, 1, 3]));
  // Reference 1 is point 11 of the first run. Reference 3 repeats that
  // point in the second run, even though the table indices differ.
  assert.throws(publish, /merges separate rim rows/u);
  sources[1]!.domain = "lining";
  publish();
  sources[1]!.domain = "wall";
  sources[1]!.id = 13;
  publish();
});

test("a body row outside the split cannot reuse its middle point through another source run", () => {
  const sources = [{ domain: "wall", id: 10, count: 3 }, { domain: "wall", id: 11 }];
  const publish = () => humanSkinPhysicalRows({
    bodyMesh: {
      positions: new Float32Array(15), normals: null, indices: [0, 1, 2, 2, 3, 4], uvs: null, skin: null,
      physicalVertices: { sources, vertices: [3, 0, 1, 2, 3] },
    },
    eyeMeshes: [], mouthMeshes: [], revision: "subdivision",
    surfaceNet: { rims: {}, splits: [Int32Array.of(1, 2, 3)] },
  }, (_, table) => assert.deepEqual(table.vertices, [3, 0, 1, 2, 3]));
  assert.throws(publish, /merges a rim or split with body row 0/u);
  // The two unrelated copies can still share a point in their own domain.
  sources[1]!.domain = "lining";
  publish();
});

test("UV copies and pruning preserve a child address and keep coincident walls separate", () => {
  const bodyMesh: IAutoMovieMesh = {
    positions: new Float32Array(36), normals: null, indices: [5, 3, 4], uvs: null, skin: null,
  };
  const skin = { bodyMesh, eyeMeshes: [], mouthMeshes: [], revision: "rim", surfaceNet: net };
  humanSkinPhysicalRows(skin, (_, physicalVertices) => {
    const split = splitHumanSkinMesh({ ...bodyMesh, physicalVertices }, {
      sources: Int32Array.from({ length: 13 }, (_, i) => i === 12 ? 5 : i),
      indices: Uint32Array.of(12, 3, 4), uvs: new Float32Array(26),
    }, undefined);
    const cut = pruneHumanSkinMeshVertices(split, Array.from({ length: 13 }, (_, i) => i !== 5));
    const rows = cut.mesh.physicalVertices!;
    const child = rows.vertices[cut.vertexMap[12]!]!;
    assert.equal(child, 5);
    assert.equal(indexHumanRims(net, 12).get(child)![0]!.fraction, 0.25);
    assert.equal(rows.vertices[cut.vertexMap[3]!], 3);
    const vertices = [...physicalVertices.vertices];
    vertices[3] = 1;
    assert.throws(() => humanSkinPhysicalRows({
      ...skin, bodyMesh: { ...bodyMesh, physicalVertices: { ...physicalVertices, vertices } },
    }, () => undefined), /merges separate rim rows/u);
  });
});
