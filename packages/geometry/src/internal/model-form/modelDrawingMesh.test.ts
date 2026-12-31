import type { IAutoMovieConstructionLoft, IAutoMovieModelDrawing } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { modelDrawingMesh } from "./modelDrawingMesh";

test("lofts signed elliptic sections with marked corners and curves between stations", () => {
  const form = (outline: IAutoMovieModelDrawing.ISection["outline"]): IAutoMovieModelDrawing.ILoft => ({
    type: "loft", name: "crown", axis: { type: "level", origin: null },
    loops: [{ name: "rim", sections: [
      { station: 0, outline, curve: { quarter: "end", segments: 3 } },
      { station: 0.1, outline },
    ] }],
  });
  const base = { center: { x: 0, y: 0 }, radii: { x: 0.02, y: 0.01 }, from: 0 };
  const start = { mark: "a", corner: true };
  const end = { mark: "b", corner: true };
  const half = form([
    { ...base, to: -180, segments: 2, start, end },
    { point: [-0.02, 0.02], corner: true }, { point: [0.02, 0.02], corner: true },
  ]);
  const explicit = form([
    { point: [0.02, 0], ...start }, { point: [0, -0.01] }, { point: [-0.02, 0], ...end },
    { point: [-0.02, 0.02], corner: true }, { point: [0.02, 0.02], corner: true },
  ]);
  assert.deepEqual(modelDrawingMesh(half), modelDrawingMesh(explicit));
  const closed = modelDrawingMesh(form([{ ...base, to: 360, segments: 8 }]));
  assert.ok(inspectMeshTopology(closed).watertight);
  assert.throws(() => modelDrawingMesh(form([{ ...base, to: 360, end }])), /whole ellipse/);
  assert.throws(() => modelDrawingMesh(form([{ ...base, to: 360, segments: 2 ** 31 }])), /budget/);
});

function loop(name: string, size: number): IAutoMovieConstructionLoft.ILoop {
  return {
    name, sections: [-1, 1].map((station) => ({
      station, outline: [[size, size], [-size, size], [-size, -size], [size, -size]].map(([x, y]) =>
        ({ point: [x!, y!], corner: true })),
    })),
  };
}

test("closes the two ends around an open through hole in a rotated section plane", () => {
  const form: IAutoMovieConstructionLoft = {
    type: "loft", name: "square",
    axis: { type: "straight", origin: { x: 2, y: 0, z: 0 }, u: { x: 0, y: 1, z: 0 }, v: { x: 0, y: 0, z: -1 } },
    loops: [loop("outer", 1), { ...loop("bore", 0.5), hole: true }],
  };
  const mesh = modelDrawingMesh(form);
  assert.deepEqual(modelDrawingMesh(form), mesh);
  const topology = inspectMeshTopology(mesh);
  assert.ok(topology.watertight && !topology.degenerate);
  assert.ok(Math.abs(topology.volume - 6) <= 1e-12);
  const xs = Array.from(mesh.positions).filter((_, i) => i % 3 === 0);
  assert.ok(Math.abs(Math.min(...xs) - 1) <= 1e-12 && Math.abs(Math.max(...xs) - 3) <= 1e-12);
});

test("a meridian that returns to its start is a ring open round the axis", () => {
  const corners = [[1, 0], [2, 0], [2, 3], [1, 3]].map(([x, y]) => ({ x: x!, y: y! }));
  const ring = modelDrawingMesh({ type: "revolve", profile: [...corners, corners[0]!] });
  const topology = inspectMeshTopology(ring);
  assert.ok(topology.watertight && !topology.degenerate && !topology.nonManifoldEdges);
  assert.ok(topology.volume < 9 * Math.PI && topology.volume > 8.9 * Math.PI, `${topology.volume}`);
  const { positions: p } = ring;
  const radii = Array.from({ length: p.length / 3 }, (_, i) => Math.hypot(p[3 * i]!, p[3 * i + 2]!));
  assert.ok(radii.every((radius) => radius >= 1 - 1e-12 && radius <= 2 + 1e-12));
  // Without the return its ends close in discs that meet the axis.
  const solid = inspectMeshTopology(modelDrawingMesh({ type: "revolve", profile: corners.slice(1, 3) }));
  assert.ok(Math.abs(3 * solid.volume - 4 * topology.volume) <= 0.02 * solid.volume);
});

test("a turned solid that covers a part of the circle ends in a flat face at each side", () => {
  const corners = [[1, 0], [2, 0], [2, 3], [1, 3]].map(([x, y]) => ({ x: x!, y: y! }));
  for (const [profile, whole] of [
    [[...corners, corners[0]!], 9 * Math.PI], [corners.slice(1, 3), 12 * Math.PI],
  ] as const) {
    const { positions: p, ...mesh } = modelDrawingMesh({ type: "revolve", profile, arc: { from: 0, to: 90 } });
    const topology = inspectMeshTopology({ positions: p, ...mesh });
    assert.ok(topology.watertight && !topology.degenerate && !topology.nonManifoldEdges);
    assert.ok(4 * topology.volume < whole && 4 * topology.volume > 0.98 * whole, `${topology.volume}`);
    // A quarter from +X toward +Z leaves the other three empty.
    for (const axis of [0, 2]) {
      const values = Array.from(p).filter((_, i) => i % 3 === axis);
      assert.ok(Math.min(...values) >= -1e-12 && Math.abs(Math.max(...values) - 2) <= 1e-12);
    }
  }
});

test("a loop that starts inside the body is a pocket with a floor and one that stands on that floor is its field", () => {
  // A slab from -1 to 1 with a pocket from 0.5 up, in whose floor stands a field of 0.25.
  const [slab, pocket, field] = [[1, -1, 1], [0.75, 0.5, 1], [0.5, 0.5, 0.75]].map(([size, from, to], i) => {
    const { sections, ...rest } = loop(`loop${i}`, size!);
    return { ...rest, sections: sections.map((section, k) => ({ ...section, station: [from!, to!][k]! })) };
  });
  const topology = inspectMeshTopology(modelDrawingMesh({
    type: "loft", name: "leaf", axis: { type: "level", origin: null },
    loops: [slab!, { ...pocket!, hole: true }, field!],
  }));
  assert.ok(topology.watertight && !topology.degenerate && !topology.nonManifoldEdges);
  assert.ok(Math.abs(topology.volume - (8 - 1.5 * 1.5 * 0.5 + 0.25)) <= 1e-12, `${topology.volume}`);
});

test("a group places each body as an anchor does and lets bodies share a face", () => {
  const post = { type: "bevel", width: 1, height: 2, depth: 1, inset: 0.25 } as const;
  const single = inspectMeshTopology(modelDrawingMesh(post));
  const mesh = modelDrawingMesh({ type: "group", bodies: [
    { form: post },
    // Turned a quarter about Z, its reach along X points up and its length along -X.
    { form: post, offset: { x: 3 }, turn: { z: 90 }, reach: { x: 5, y: 1 } },
    { form: { type: "group", bodies: [{ form: post, offset: { x: 1 } }] } },
  ] });
  const bounds = (from: number, to: number): number[] => {
    const points = Array.from(mesh.positions).slice(from * mesh.positions.length, to * mesh.positions.length);
    return [0, 1, 2].flatMap((axis) => {
      const values = points.filter((_, i) => i % 3 === axis);
      return [Math.min(...values), Math.max(...values)];
    });
  };
  for (const [at, expected] of [
    [0, [-0.5, 0.5, -1, 1, -0.5, 0.5]], [1, [1, 3, 4.5, 5.5, -0.5, 0.5]], [2, [0.5, 1.5, -1, 1, -0.5, 0.5]],
  ] as const)
    for (const [i, value] of bounds(at / 3, (at + 1) / 3).entries())
      assert.ok(Math.abs(value - expected[i]!) <= 1e-12, `body ${at}: ${value} for ${expected[i]}`);
  const { degenerate, volume } = inspectMeshTopology(mesh);
  assert.ok(!degenerate && Math.abs(volume - 3 * single.volume) <= 1e-12);
  assert.throws(() => modelDrawingMesh({ type: "group", bodies: [] }), /body/);
  assert.throws(() => modelDrawingMesh({ type: "group", bodies: [{ form: post }, { form: { ...post, inset: 1 } }] }), /inset/);
});

test("rejects excessive work before reading outlines or allocating rings", () => {
  let reads: number = 0;
  const knot: IAutoMovieConstructionLoft.IKnot = {
    get point(): never { ++reads; return assert.fail("point"); },
  };
  const outline: IAutoMovieConstructionLoft.IKnot[] = new Array<IAutoMovieConstructionLoft.IKnot>(1_000_000).fill(knot);
  assert.throws(() => modelDrawingMesh({
    type: "loft", name: "oversized", axis: { type: "level", origin: null },
    loops: [{ name: "skin", sections: [0, 1].map((station) => ({ station, outline })) }],
  }), /budget/);
  assert.throws(() => modelDrawingMesh({ type: "revolve", profile: [{ x: 1e10, y: 0 }, { x: 1e10, y: 1 }] }), /budget/);
  assert.equal(reads, 0);
});

test("reports bad outlines, negative radii and invalid triangle indices", () => {
  assert.throws(() => modelDrawingMesh({
    type: "loft", name: "broken", axis: { type: "level", origin: null }, loops: [],
  }), /loop/i);
  assert.throws(() => modelDrawingMesh({ type: "revolve", profile: [{ x: -1, y: 0 }, { x: 1, y: 1 }] }), /radii/);
  assert.throws(() => modelDrawingMesh({ type: "mesh", mesh: {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, skin: null, indices: [0, 1, 8],
  } }), /index|indices/i);
});

test("bevel computes inset halves once and mesh normals avoid copying index buffers", () => {
  // E9: bevel reads inset once instead of 8 times across sign triples.
  let insetReads: number = 0;
  const bevel = modelDrawingMesh({
    type: "bevel",
    width: 1,
    height: 2,
    depth: 3,
    get inset(): number {
      ++insetReads;
      return 0.2;
    },
  });
  assert.ok(inspectMeshTopology(bevel).watertight);
  assert.ok(insetReads <= 2, `bevel read inset ${insetReads} times`);

  // MX83: indexed and unindexed meshes without normals compute normals without Array.from copies.
  const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const makeTrackedIndices = (): { readonly indices: number[]; readonly reads: () => number } => {
    let count: number = 0;
    const arr: number[] = [0, 1, 2];
    for (let i: number = 0; i < 3; ++i) {
      const val: number = i;
      Object.defineProperty(arr, i, {
        enumerable: true,
        get(): number {
          ++count;
          return val;
        },
      });
    }
    return { indices: arr, reads: () => count };
  };
  const trackedMissing = makeTrackedIndices();
  const indexed = modelDrawingMesh({
    type: "mesh",
    mesh: { positions, normals: null, uvs: null, skin: null, indices: trackedMissing.indices },
  });
  assert.deepEqual(indexed.normals, [0, 0, 1, 0, 0, 1, 0, 0, 1]);
  const trackedSupplied = makeTrackedIndices();
  const supplied = {
    positions,
    normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
    uvs: null,
    skin: null,
    indices: trackedSupplied.indices,
  };
  assert.equal(modelDrawingMesh({ type: "mesh", mesh: supplied }), supplied);
  // Computing missing normals reads each index exactly once in normalsOf (delta === 3, not 6 from Array.from + normalsOf).
  assert.equal(trackedMissing.reads() - trackedSupplied.reads(), 3);
  const unindexed = modelDrawingMesh({
    type: "mesh",
    mesh: { positions, normals: null, uvs: null, skin: null, indices: null },
  });
  assert.deepEqual(unindexed.normals, [0, 0, 1, 0, 0, 1, 0, 0, 1]);
});
