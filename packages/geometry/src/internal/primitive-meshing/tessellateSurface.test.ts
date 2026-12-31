import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSurface } from "@automovie/interface";

import { tessellateSpace } from "./tessellateSpace";
import { tessellateSurface } from "./tessellateSurface";

describe("tessellateSurface", (): void => {
  test("subdivides a heightfield footprint along lattice cuts and evaluates knot heights", (): void => {
    // A [0, 2] x [0, 2] footprint over a 3 x 3 lattice at spacing 1 m -> 4 clipped cells = 8 triangles, 9 vertices!
    const hill: IAutoMovieSurface = {
      id: "hill",
      kind: "floor",
      polygon: [
        { x: 0, y: 0, z: 0 },
        { x: 2, y: 0, z: 0 },
        { x: 2, y: 0, z: 2 },
        { x: 0, y: 0, z: 2 },
      ],
      height: {
        kind: "heightfield",
        originX: 0,
        originZ: 0,
        spacingX: 1,
        spacingZ: 1,
        columns: 3,
        rows: 3,
        samples: [0, 0, 0, 0, 1.5, 0, 0, 0, 0],
      },
    };
    const drawn = tessellateSurface(hill);
    assert.ok(drawn.success);
    const mesh = drawn.value;
    assert.equal(mesh.positions.length, 9 * 3);
    assert.equal(mesh.indices.length, 8 * 3);
    // Centre vertex at (1, 1.5, 1) must appear in the tessellated positions!
    const heights = mesh.positions.filter((_: number, i: number) => i % 3 === 1);
    assert.ok(heights.some((y) => Math.abs(y - 1.5) <= 1e-12));
  });

  test("draws a floor around an opening with the corners of both alone, so that no side is met by half another", (): void => {
    const ring = (low: number, high: number) => [[low, low], [high, low], [high, high], [low, high]].map(([x, z]) => ({ x: x!, y: 0, z: z! }));
    const drawn = tessellateSurface({
      id: "gallery", kind: "floor", polygon: ring(0, 6), holes: [ring(2, 3)], height: { kind: "constant", value: 1 },
    });
    assert.ok(drawn.success);
    const { positions, indices } = drawn.value;
    assert.equal(positions.length, 8 * 3);
    let area: number = 0;
    const edges: Map<string, number> = new Map();
    for (let at: number = 0; at < indices.length; at += 3) {
      const corners: readonly number[] = [0, 1, 2].map((k: number): number => indices[at + k]!);
      const [a, b, c] = corners.map((v: number): readonly [number, number] => [positions[3 * v]!, positions[3 * v + 2]!]) as [[number, number], [number, number], [number, number]];
      area += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
      corners.forEach((v: number, k: number): void => {
        const key: string = [v, corners[(k + 1) % 3]!].sort((one, other) => one - other).join();
        edges.set(key, (edges.get(key) ?? 0) + 1);
      });
    }
    assert.equal(area, 36 - 1);
    // The four sides of either ring have one triangle, and every other edge two.
    assert.deepEqual([1, 2].map((count) => [...edges.values()].filter((one) => one === count).length), [8, edges.size - 8]);
  });

  test("draws a constant height directly, and tells where a footprint has nothing to draw", (): void => {
    const flat: IAutoMovieSurface = {
      id: "pad",
      kind: "platform",
      polygon: [
        { x: 0, y: 0, z: 0 },
        { x: 2, y: 0, z: 0 },
        { x: 2, y: 0, z: 1 },
        { x: 0, y: 0, z: 1 },
      ],
      height: { kind: "constant", value: 3 },
    };
    const drawn = tessellateSurface(flat);
    assert.ok(drawn.success);
    const flatMesh = drawn.value;
    assert.equal(flatMesh.positions.length, 4 * 3);
    assert.equal(flatMesh.indices.length, 2 * 3);

    const degenerate: IAutoMovieSurface = {
      id: "line",
      kind: "platform",
      polygon: [
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 2, y: 0, z: 0 },
      ],
      height: { kind: "constant", value: 0 },
    };
    const line = tessellateSurface(degenerate);
    assert.ok(!line.success && line.value === null);
    assert.deepEqual(line.errors.map(({ path }) => path), ["$input.polygon"]);
    const beside = tessellateSurface({ ...flat, height: {
      kind: "heightfield", originX: 10, originZ: 10, spacingX: 1, spacingZ: 1, columns: 2, rows: 2, samples: [5, 1, 2, 3],
    } });
    // Beside its samples a heightfield goes on at the height of its border.
    assert.ok(beside.success);
    const { positions } = beside.value;
    assert.ok(Array.from(positions).every((value: number, i: number): boolean => i % 3 !== 1 || value === 5));
    for (const [x, z] of [[0, 0], [2, 0], [2, 1], [0, 1]] as const)
      assert.ok(Array.from({ length: positions.length / 3 }, (_: unknown, i: number): number => i)
        .some((i: number): boolean => positions[3 * i] === x && positions[3 * i + 2] === z), `corner ${x}, ${z}`);
    const both = tessellateSpace({ id: "yard", surfaces: [flat, degenerate], walkable: [] });
    assert.deepEqual(both.map(({ success }) => success), [true, false]);
    assert.ok(!both[1]!.success);
    assert.deepEqual(both[1]!.errors.map(({ path }) => path), ["$input.surfaces[1].polygon"]);

    // A self-crossing bow-tie footprint preserves drawable regions and its original crossing finding.
    const bowtie = tessellateSurface({
      id: "bowtie",
      kind: "platform",
      polygon: [
        { x: 0, y: 0, z: 0 },
        { x: 2, y: 0, z: 2 },
        { x: 2, y: 0, z: 0 },
        { x: 0, y: 0, z: 2 },
      ],
      height: { kind: "constant", value: 1 },
    });
    assert.ok(!bowtie.success && bowtie.value !== null);
    assert.ok(bowtie.value.indices.length >= 6);
    assert.ok(bowtie.errors.some(({ reason }) => /crosses itself/u.test(reason)));
  });
});
