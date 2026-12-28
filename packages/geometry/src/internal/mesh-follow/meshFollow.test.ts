import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import * as Mesh from "../../skinning/AutoMovieGeometryMeshFollow";
import type { IMeshSurface } from "./IMeshSurface";

const settings = { cell: 0.022, detour: 0.004, home: 0.05 };

function prepareMeshFollow(surface: IMeshSurface): ReturnType<typeof Mesh.prepare> {
  return Mesh.prepare(surface, undefined, undefined, settings);
}

/** Six equal triangles around the origin, outward along `+Z`. */
const hexagon: IMeshSurface = {
  positions: [0, 0, 0, ...[0, 1, 2, 3, 4, 5].flatMap((i) =>
    [AutoMovieGeometryMath.cos(i * Math.PI / 3), AutoMovieGeometryMath.sin(i * Math.PI / 3), 0])],
  indices: [0, 1, 2, 3, 4, 5].flatMap((i) => [0, 1 + i, 1 + (i + 1) % 6]),
};

function follow(wearer: IMeshSurface, points: readonly number[]): Mesh.Follow {
  const prepared = prepareMeshFollow(wearer);
  assert.ok(prepared.success, prepared.success ? "" : JSON.stringify(prepared));
  const bound = prepared.value(points);
  assert.ok(bound.success, bound.success ? "" : JSON.stringify(bound));
  return bound.value;
}

function move(skin: readonly number[], run: Mesh.Follow, count: number): Float64Array {
  const out: Float64Array = new Float64Array(3 * count);
  run(skin, out);
  return out;
}

const points: readonly number[] = [
  0.1, 0.05, 0.02, 0.4, 0.1, 0.01, 0.3, -0.45, 0.03, 0.7, 0.3, 0.02, -0.7, 0.1, -0.01,
];

describe("mesh follow", () => {
  it("leaves every point in place on the neutral skin", () => {
    const out = move(Array.from(hexagon.positions), follow(hexagon, points), 5);
    for (const [i, value] of points.entries()) assert.ok(nclose(out[i]!, value, 1e-6));
  });

  it("carries the points through a rigid motion", () => {
    const turn = (p: ArrayLike<number>): number[] => Array.from({ length: p.length / 3 }, (_, i) =>
      [p[3 * i + 2]! + 3, p[3 * i]! - 1, p[3 * i + 1]! + 2]).flat();
    const out = move(turn(hexagon.positions), follow(hexagon, points), 5);
    for (const [i, value] of turn(points).entries()) assert.ok(nclose(out[i]!, value, 1e-6));
  });

  it("stretches along the skin and keeps the distance from it", () => {
    const wide = Array.from(hexagon.positions, (value) => 1.5 * value);
    const out = move(wide, follow(hexagon, points), 5);
    for (const [i, value] of points.entries())
      assert.ok(nclose(out[i]!, i % 3 === 2 ? value : 1.5 * value, 1e-6));
  });

  it("keeps layers over one another together on a bent skin", () => {
    const cone = Array.from(hexagon.positions, (value, i) => i > 2 && i % 3 === 2 ? -0.5 : value);
    // The middle layer stays in the middle, though the faces below turn apart.
    const out = move(cone, follow(hexagon, [0.003, 0.002, 0.004, 0.003, 0.002, 0.01, 0.003, 0.002, 0.016]), 3);
    for (const i of [0, 1, 2]) assert.ok(nclose(out[3 + i]!, (out[i]! + out[6 + i]!) / 2, 1e-12));
    const apart = AutoMovieGeometryMath.hypot(out[6]! - out[0]!, out[7]! - out[1]!, out[8]! - out[2]!);
    assert.ok(apart > 0.009 && apart <= 0.012, `${apart}`);
  });

  it("carries bound points across an edge of a bent skin without a step", () => {
    const bent = Array.from(hexagon.positions, (value, i) => i === 3 * 1 + 2 ? 0.6 : value);
    const at = (y: number): Float64Array => move(bent, follow(hexagon, [0.3, y, 0.05]), 1);
    const [above, below] = [at(1e-9), at(-1e-9)];
    for (const i of [0, 1, 2]) assert.ok(nclose(above[i]!, below[i]!, 1e-6));
  });

  it("keeps to its own wall where a cell reaches two", () => {
    // Two walls 10 mm apart that join in a floor 60 mm below.
    const profile = [[-0.005, 0.06], [-0.005, 0.03], [-0.005, 0], [0.005, 0], [0.005, 0.03], [0.005, 0.06]] as const;
    const wall = (part: number): number[] => profile.flatMap(([x, z], i) =>
      [0, 0.05].flatMap((y) => [i > 2 ? x + part : x, y, z]));
    const pit: IMeshSurface = {
      positions: wall(0),
      indices: [0, 2, 4, 6, 8].flatMap((i) => [i, i + 2, i + 3, i, i + 3, i + 1]),
    };
    const out = move(wall(0.3), follow(pit, [-0.004, 0.025, 0.05, 0.004, 0.025, 0.05]), 2);
    assert.ok(nclose(out[0]!, -0.004, 1e-9), `${out[0]}`);
    assert.ok(nclose(out[3]!, 0.304, 1e-9), `${out[3]}`);
  });

  it("carries bound points over a seam whose copies the indices name as one", () => {
    const split: IMeshSurface = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
      // Rows 3 and 5 are copies of the rows 1 and 2.
      indices: [0, 1, 2, 1, 4, 2],
    };
    // Lift the far corner: a point over the seam lies between both faces.
    const posed = Array.from(split.positions);
    posed[14] = 0.3;
    const height = (at: number): number => move(posed, follow(split, [at, at, 0]), 1)[2]!;
    assert.ok(height(0.5) >= 0 && height(0.5) < 0.3 * 0.022);
    assert.ok(height(0.6) > 0);
  });

  it("a collapsed support face preserves the offset on its surviving shared edge", () => {
    const rest = [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0];
    const run = follow({ positions: rest, indices: [0, 1, 2, 2, 1, 3] },
      [0.11, 0.11, 0.022, 0.11, 0.11, 0.044]);
    const flat = [0.5, 0.5, 0, ...rest.slice(3)];
    const turn = (skin: number[]): number[] => skin.map((_, i) => skin[i - i % 3 + (i + 2) % 3]!);
    for (const skin of [rest, flat, turn(flat), turn(rest), turn(flat), flat, rest]) {
      const out = move(skin, run, 2);
      const axis = skin === flat || skin === rest ? 2 : 0;
      assert.ok(nclose(out[axis]!, 0.022, 1e-12));
      assert.ok(nclose(out[axis + 3]!, 0.044, 1e-12));
    }
  });

  it("refuses a folded-in third face and a face without area", () => {
    const third = prepareMeshFollow({
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1],
      indices: [0, 1, 2, 1, 0, 3, 0, 1, 4],
    });
    assert.ok(!third.success);
    const flat = prepareMeshFollow({
      positions: [0, 0, 0, 1, 0, 0, 2, 0, 0], indices: [0, 1, 2],
    });
    assert.ok(flat.success);
    assert.ok(!flat.value([0.2, 0, 0.1]).success);
  });

  it("reuses the supplied hierarchy and reports original collapsed face ordinals", () => {
    const surface = { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 0, 0, 0, 1, 2] };
    const sheet = Mesh.prepareSheet(surface.indices, 3);
    const root = Mesh.box(sheet, surface.positions);
    const prepared = Mesh.prepare(surface, sheet, root, settings);
    assert.ok(prepared.success);
    const bound = prepared.value([0, 0, 0.022], Uint32Array.of(0));
    assert.ok(bound.success);
    const faces: number[] = [];
    bound.value(new Float64Array(9), new Float64Array(3), (face) => faces.push(face));
    assert.deepEqual(faces, [1]);
    assert.equal(prepared.value([0, 0, 0], Uint32Array.of(1)).success, false);
    assert.equal(Mesh.prepare(surface, sheet, root, { ...settings, cell: 0 }).success, false);
  });

  it("Mesh.box.face reads each vertex coordinate once with no redundant passes (W56)", () => {
    const raw: number[] = [1, -2, 3, -4, 5, 0.5, 2, 1, -6];
    let posReads: number = 0;
    const tracked: number[] = new Proxy(raw, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++posReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const entry = Mesh.box.face([0, 1, 2], tracked, 0);
    assert.deepEqual(entry.low, [-4, -2, -6]);
    assert.deepEqual(entry.high, [2, 5, 3]);
    assert.deepEqual(entry.centre, [-1, 1.5, -1.5]);
    // Direct scalar reads touch each of the 9 coordinates once (old low+high .map read all 9 twice = 18).
    assert.equal(posReads, 9, `expected 9 coordinate reads, got ${posReads}`);
  });
});
