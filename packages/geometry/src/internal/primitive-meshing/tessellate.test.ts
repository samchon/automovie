import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePrimitiveShape, IAutoMovieTessellation } from "@automovie/interface";

import { tessellate } from "./tessellate";

// Vertex count and the low and high y of a tessellation.
function shape(mesh: IAutoMovieTessellation): [number, number, number] {
  const ys: number[] = mesh.positions.filter((_: number, at: number): boolean => at % 3 === 1);
  return [mesh.positions.length / 3, Math.min(...ys), Math.max(...ys)];
}

// Sixteen sides and twelve bands where a shape states no deviation.
describe("tessellate", (): void => {
  test("meshes a box as 24 flat-shaded corners and a plane as a zero-height box", (): void => {
    assert.deepEqual(shape(tessellate({ type: "box", width: 2, height: 4, depth: 6 })), [24, -2, 2]);
    const plane: IAutoMovieTessellation = tessellate({ type: "plane", width: 2, depth: 6 });
    assert.deepEqual([plane.positions.length / 3, plane.indices.length], [24, 36]);
    assert.ok(plane.positions.every((value: number, at: number): boolean => at % 3 !== 1 || value === 0));
  });

  test("meshes a sphere with 13 rows of 17 seam-inclusive vertices", (): void => {
    const mesh: IAutoMovieTessellation = tessellate({ type: "sphere", radius: 2 });
    assert.deepEqual(shape(mesh), [13 * 17, -2, 2]);
    assert.equal(mesh.indices.length, 11 * 16 * 6);
  });

  test("meshes a capsule as a sphere split by its body height", (): void => {
    const mesh: IAutoMovieTessellation = tessellate({ type: "capsule", radius: 1, height: 2 });
    assert.deepEqual(shape(mesh), [14 * 17, -2, 2]);
    assert.equal(mesh.indices.length, 12 * 16 * 6);
  });

  test("keeps every facet within the deviation a shape states", (): void => {
    for (const radius of [0.01, 0.4, 30])
      for (const share of [0.3, 0.02, 0.001])
        for (const type of ["sphere", "capsule", "cylinder", "cone"] as const) {
          const deviation: number = radius * share;
          const mesh: IAutoMovieTessellation = tessellate(type === "sphere" ? { type, radius, deviation } : { type, radius, height: radius, deviation });
          let worst: number = 0;
          for (let i: number = 0; i < mesh.indices.length; i += 3) {
            const [x, y, z]: number[] = [0, 1, 2].map((k: number): number =>
              [0, 1, 2].reduce((sum: number, c: number): number => sum + mesh.positions[3 * mesh.indices[i + c]! + k]! / 3, 0));
            // Distance under the round surface at the facet's middle.
            const axial: number = type === "sphere" ? y! : Math.max(0, Math.abs(y!) - radius / 2);
            if (type === "sphere" || type === "capsule") worst = Math.max(worst, radius - Math.hypot(x!, axial, z!));
          }
          for (let i: number = 0; i < mesh.indices.length; i += 3)
            for (let c: number = 0; c < 3; ++c) {
              const [a, b]: number[] = [3 * mesh.indices[i + c]!, 3 * mesh.indices[i + ((c + 1) % 3)]!];
              const [p, q]: number[] = [Math.hypot(mesh.positions[a!]!, mesh.positions[a! + 2]!), Math.hypot(mesh.positions[b!]!, mesh.positions[b! + 2]!)];
              // A side of a circle about the axis lies under it in its middle.
              if (mesh.positions[a! + 1] === mesh.positions[b! + 1] && Math.abs(p! - radius) < 1e-9 * radius && Math.abs(q! - radius) < 1e-9 * radius)
                worst = Math.max(worst, radius - Math.hypot(mesh.positions[a!]! + mesh.positions[b!]!, mesh.positions[a! + 2]! + mesh.positions[b! + 2]!) / 2);
            }
          assert.ok(worst > 0 && worst <= deviation * (1 + 1e-9), `${type} ${radius} ${share}: ${worst}`);
        }
  });

  test("caps both ends of a cylinder and only the base of a cone", (): void => {
    const tube: IAutoMovieTessellation = tessellate({ type: "cylinder", radius: 1, height: 2 });
    assert.deepEqual(shape(tube), [34 + 18 + 18, -1, 1]);
    assert.equal(tube.indices.length, 96 + 48 + 48);
    const cone: IAutoMovieTessellation = tessellate({ type: "cone", radius: 1, height: 2 });
    assert.deepEqual(shape(cone), [34 + 18, -1, 1]);
    assert.equal(cone.indices.length, 48 + 48);
    // The cone's lower side ring collapses to its apex.
    assert.deepEqual(cone.positions.slice(3, 6), [0, -1, 0]);
  });

  test("keeps every vertex inside its shape, every normal unit and every index on a vertex", (): void => {
    const box: IAutoMovieTessellation = tessellate({ type: "box", width: 0.4, height: 0.6, depth: 0.2 });
    for (let i: number = 0; i < box.positions.length; i += 3)
      assert.ok(Math.abs(box.positions[i]!) <= 0.2 + 1e-9 && Math.abs(box.positions[i + 1]!) <= 0.3 + 1e-9 && Math.abs(box.positions[i + 2]!) <= 0.1 + 1e-9);
    const ball: IAutoMovieTessellation = tessellate({ type: "sphere", radius: 0.5 });
    for (let i: number = 0; i < ball.positions.length; i += 3) assert.ok(Math.abs(Math.hypot(...ball.positions.slice(i, i + 3)) - 0.5) <= 1e-6, `vertex ${i / 3}`);
    for (const shape of SHAPES) {
      const mesh: IAutoMovieTessellation = tessellate(shape);
      const count: number = mesh.positions.length / 3;
      assert.ok(count > 0 && mesh.positions.length % 3 === 0 && mesh.normals.length === mesh.positions.length, shape.type);
      assert.ok(mesh.indices.length > 0 && mesh.indices.length % 3 === 0, shape.type);
      assert.ok(mesh.indices.every((index: number): boolean => index >= 0 && index < count), shape.type);
      for (let i: number = 0; i < mesh.normals.length; i += 3)
        assert.ok(Math.abs(Math.hypot(...mesh.normals.slice(i, i + 3)) - 1) <= 1e-9, `${shape.type} unit normal at ${i / 3}`);
    }
  });

  test("closes each solid outward around the volume of its own lattice", (): void => {
    // A regular 16-gon of circumradius r, and a sphere as 12 stacked frusta of such polygons.
    const ngon = (r: number): number => 8 * r * r * Math.sin(Math.PI / 8);
    const sphere = (r: number): number => {
      let v: number = 0;
      for (let band: number = 0; band < 12; ++band) {
        const [upper, lower]: number[] = [(Math.PI * band) / 12, (Math.PI * (band + 1)) / 12];
        const [a, b]: number[] = [ngon(r * Math.sin(upper!)), ngon(r * Math.sin(lower!))];
        v += (r * (Math.cos(upper!) - Math.cos(lower!)) * (a! + b! + Math.sqrt(a! * b!))) / 3;
      }
      return v;
    };
    for (const [shape, expected] of [
      [{ type: "box", width: 0.4, height: 0.6, depth: 0.2 }, 0.4 * 0.6 * 0.2],
      [{ type: "sphere", radius: 0.5 }, sphere(0.5)],
      [{ type: "sphere", radius: 0.2 }, sphere(0.2)],
      [{ type: "cylinder", radius: 0.3, height: 1 }, ngon(0.3)],
      [{ type: "cone", radius: 0.3, height: 1 }, ngon(0.3) / 3],
      [{ type: "capsule", radius: 0.2, height: 1 }, sphere(0.2) + ngon(0.2)],
    ] satisfies [IAutoMoviePrimitiveShape, number][]) {
      const mesh: IAutoMovieTessellation = tessellate(shape);
      assert.ok(watertight(mesh), `${shape.type} watertight`);
      assert.ok(windsAlongNormals(mesh), `${shape.type} winding`);
      assert.ok(Math.abs(signedVolume(mesh) - expected) <= 1e-12, `${shape.type} volume ${signedVolume(mesh)}`);
      if (shape.type === "capsule")
        for (let i: number = 0; i < mesh.positions.length; i += 3) {
          const axialGap: number = Math.max(0, Math.abs(mesh.positions[i + 1]!) - 0.5);
          assert.ok(Math.abs(Math.hypot(mesh.positions[i]!, axialGap, mesh.positions[i + 2]!) - 0.2) <= 1e-12, "capsule swept sphere");
        }
      if (shape.type === "cone")
        for (let i: number = 0; i < 2 * 17; ++i) assert.ok(Math.abs(mesh.normals[3 * i + 1]! + 0.3 / Math.hypot(1, 0.3)) <= 1e-9, "cone slant");
    }
    const plane: IAutoMovieTessellation = tessellate({ type: "plane", width: 2, depth: 3 });
    assert.ok(windsAlongNormals(plane), "plane winding");
    assert.ok(Math.abs(signedVolume(plane)) <= 1e-12, "plane volume");
  });
});

const SHAPES: IAutoMoviePrimitiveShape[] = [
  { type: "box", width: 0.4, height: 0.6, depth: 0.2 },
  { type: "sphere", radius: 0.5 },
  { type: "cylinder", radius: 0.3, height: 1 },
  { type: "cone", radius: 0.3, height: 1 },
  { type: "plane", width: 2, depth: 3 },
  { type: "capsule", radius: 0.2, height: 1 },
];

function signedVolume(t: IAutoMovieTessellation): number {
  const p: number[] = t.positions;
  let six: number = 0;
  for (let i: number = 0; i < t.indices.length; i += 3) {
    const [a, b, c]: number[] = [3 * t.indices[i]!, 3 * t.indices[i + 1]!, 3 * t.indices[i + 2]!];
    six +=
      p[a!]! * (p[b! + 1]! * p[c! + 2]! - p[b! + 2]! * p[c! + 1]!) +
      p[a! + 1]! * (p[b! + 2]! * p[c!]! - p[b!]! * p[c! + 2]!) +
      p[a! + 2]! * (p[b!]! * p[c! + 1]! - p[b! + 1]! * p[c!]!);
  }
  return six / 6;
}

// Every edge between distinct welded positions is shared by exactly two triangles.
function watertight(t: IAutoMovieTessellation): boolean {
  const key = (i: number): string => [0, 1, 2].map((k: number): number => Math.round(t.positions[3 * i + k]! * 1e9) || 0).join(",");
  const counts: Map<string, number> = new Map();
  for (let i: number = 0; i < t.indices.length; i += 3) {
    const keys: string[] = [0, 1, 2].map((c: number): string => key(t.indices[i + c]!));
    if (new Set(keys).size < 3) return false;
    for (let e: number = 0; e < 3; ++e) {
      const edge: string = [keys[e]!, keys[(e + 1) % 3]!].sort().join("|");
      counts.set(edge, (counts.get(edge) ?? 0) + 1);
    }
  }
  return counts.size > 0 && [...counts.values()].every((n: number): boolean => n === 2);
}

// Every nondegenerate triangle's geometric normal agrees with the sum of its vertex normals.
function windsAlongNormals(t: IAutoMovieTessellation): boolean {
  const [p, n]: number[][] = [t.positions, t.normals];
  let seen: number = 0;
  for (let i: number = 0; i < t.indices.length; i += 3) {
    const [a, b, c]: number[] = [3 * t.indices[i]!, 3 * t.indices[i + 1]!, 3 * t.indices[i + 2]!];
    const u: number[] = [0, 1, 2].map((k: number): number => p![b! + k]! - p![a! + k]!);
    const w: number[] = [0, 1, 2].map((k: number): number => p![c! + k]! - p![a! + k]!);
    const g: number[] = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!];
    if (Math.hypot(g[0]!, g[1]!, g[2]!) < 1e-12) continue;
    ++seen;
    if ([0, 1, 2].reduce((sum: number, k: number): number => sum + g[k]! * (n![a! + k]! + n![b! + k]! + n![c! + k]!), 0) <= 0) return false;
  }
  return seen > 0;
}
