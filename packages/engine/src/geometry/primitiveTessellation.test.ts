import { AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMovieMesh,
  IAutoMoviePrimitiveShape,
  IAutoMovieTessellation,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit.ts";

describe("primitive tessellation", () => {
  test("publishes the authored primitive lattice, matching normals and indices", (): void => {
    const box: IAutoMovieTessellation = AutoMovieEngineGeometry.tessellate({
      type: "box",
      width: 0.4,
      height: 0.6,
      depth: 0.2,
    });
    assert.deepStrictEqual(box.positions.length / 3, 24, "box vertices");
    assert.deepStrictEqual(box.indices.length, 36, "box indices");
    for (let i: number = 0; i < box.positions.length; i += 3) {
      assert(Math.abs(box.positions[i]!) <= 0.2 + 1e-9, "x within");
      assert(Math.abs(box.positions[i + 1]!) <= 0.3 + 1e-9, "y within");
      assert(Math.abs(box.positions[i + 2]!) <= 0.1 + 1e-9, "z within");
    }

    const sphere: IAutoMovieTessellation = AutoMovieEngineGeometry.tessellate({
      type: "sphere",
      radius: 0.5,
    });
    assert(
      sphere.positions.length > 0 &&
        sphere.positions.length % 3 === 0 &&
        sphere.normals.length === sphere.positions.length,
      "sphere arrays",
    );
    for (let i: number = 0; i < sphere.positions.length; i += 3) {
      assert(
        nclose(
          Math.hypot(
            sphere.positions[i]!,
            sphere.positions[i + 1]!,
            sphere.positions[i + 2]!,
          ),
          0.5,
          1e-6,
        ),
        "on the radius",
      );
      assert(
        nclose(
          Math.hypot(
            sphere.normals[i]!,
            sphere.normals[i + 1]!,
            sphere.normals[i + 2]!,
          ),
          1,
          1e-6,
        ),
        "unit normal",
      );
    }

    const shapes: IAutoMoviePrimitiveShape[] = [
      { type: "box", width: 0.4, height: 0.6, depth: 0.2 },
      { type: "sphere", radius: 0.5 },
      { type: "cylinder", radius: 0.3, height: 1 },
      { type: "cone", radius: 0.3, height: 1 },
      { type: "plane", width: 2, depth: 3 },
      { type: "capsule", radius: 0.2, height: 1 },
    ];
    for (const shape of shapes) {
      const t: IAutoMovieTessellation = AutoMovieEngineGeometry.tessellate(shape);
      const vertexCount: number = t.positions.length / 3;
      assert.deepStrictEqual(t.positions.length % 3, 0, `${shape.type} triples`);
      assert.deepStrictEqual(
        t.normals.length,
        t.positions.length,
        `${shape.type} normals`,
      );
      assert.deepStrictEqual(t.indices.length % 3, 0, `${shape.type} triangles`);
      assert(vertexCount > 0, `${shape.type} vertices`);
      assert(t.indices.length > 0, `${shape.type} indices exist`);
      assert(
        t.indices.every(
          (index: number): boolean => index >= 0 && index < vertexCount,
        ),
        `${shape.type} indices in range`,
      );
    }

    const mesh: IAutoMovieMesh = AutoMovieEngineGeometry.tessellateToMesh({
      type: "box",
      width: 1,
      height: 1,
      depth: 1,
    });
    assert.deepStrictEqual(mesh.positions.length, 72, "mesh floats");
    assert.deepStrictEqual(mesh.indices?.length, 36, "mesh indices");
    assert.deepStrictEqual(mesh.skin, null, "mesh skin");
  });

  test("publishes closed outward solids with the independently expected lattice volumes", (): void => {
    const SEGMENTS: number = 16;

    function ngon(r: number): number {
      return (SEGMENTS / 2) * r * r * Math.sin((2 * Math.PI) / SEGMENTS);
    }
    function sphere(r: number): number {
      let v: number = 0;
      for (let band: number = 0; band < 12; ++band) {
        const upper: number = (Math.PI * band) / 12;
        const lower: number = (Math.PI * (band + 1)) / 12;
        const a: number = ngon(r * Math.sin(upper));
        const b: number = ngon(r * Math.sin(lower));
        v +=
          (r * (Math.cos(upper) - Math.cos(lower)) * (a + b + Math.sqrt(a * b))) /
          3;
      }
      return v;
    }
    function volume(t: IAutoMovieTessellation): number {
      const p: number[] = t.positions;
      let six: number = 0;
      for (let i: number = 0; i < t.indices.length; i += 3) {
        const [a, b, c] = [
          3 * t.indices[i]!,
          3 * t.indices[i + 1]!,
          3 * t.indices[i + 2]!,
        ];
        six +=
          p[a]! * (p[b + 1]! * p[c + 2]! - p[b + 2]! * p[c + 1]!) +
          p[a + 1]! * (p[b + 2]! * p[c]! - p[b]! * p[c + 2]!) +
          p[a + 2]! * (p[b]! * p[c + 1]! - p[b + 1]! * p[c]!);
      }
      return six / 6;
    }
    function key(p: number[], i: number): string {
      return [0, 1, 2]
        .map((k: number): number => Math.round(p[3 * i + k]! * 1e9) || 0)
        .join(",");
    }
    function watertight(t: IAutoMovieTessellation): boolean {
      const counts: Map<string, number> = new Map();
      for (let i: number = 0; i < t.indices.length; i += 3) {
        const keys: string[] = [0, 1, 2].map((c: number): string =>
          key(t.positions, t.indices[i + c]!),
        );
        if (new Set(keys).size < 3) continue;
        for (let e: number = 0; e < 3; ++e) {
          const edge: string = [keys[e]!, keys[(e + 1) % 3]!]
            .sort()
            .join("|");
          counts.set(edge, (counts.get(edge) ?? 0) + 1);
        }
      }
      return (
        counts.size > 0 &&
        [...counts.values()].every((n: number): boolean => n === 2)
      );
    }
    function agrees(t: IAutoMovieTessellation): boolean {
      const p: number[] = t.positions;
      const n: number[] = t.normals;
      let seen: number = 0;
      for (let i: number = 0; i < t.indices.length; i += 3) {
        const [a, b, c] = [
          3 * t.indices[i]!,
          3 * t.indices[i + 1]!,
          3 * t.indices[i + 2]!,
        ];
        const u: number[] = [0, 1, 2].map(
          (k: number): number => p[b + k]! - p[a + k]!,
        );
        const w: number[] = [0, 1, 2].map(
          (k: number): number => p[c + k]! - p[a + k]!,
        );
        const g: number[] = [
          u[1]! * w[2]! - u[2]! * w[1]!,
          u[2]! * w[0]! - u[0]! * w[2]!,
          u[0]! * w[1]! - u[1]! * w[0]!,
        ];
        if (Math.hypot(g[0]!, g[1]!, g[2]!) < 1e-12) continue;
        ++seen;
        const m: number = [0, 1, 2].reduce(
          (sum: number, k: number): number =>
            sum + g[k]! * (n[a + k]! + n[b + k]! + n[c + k]!),
          0,
        );
        if (m <= 0) return false;
      }
      return seen > 0;
    }
    for (const [shape, expected] of [
      [{ type: "box", width: 0.4, height: 0.6, depth: 0.2 }, 0.4 * 0.6 * 0.2],
      [{ type: "sphere", radius: 0.5 }, sphere(0.5)],
      [{ type: "sphere", radius: 0.2 }, sphere(0.2)],
      [{ type: "cylinder", radius: 0.3, height: 1 }, ngon(0.3)],
      [{ type: "cone", radius: 0.3, height: 1 }, ngon(0.3) / 3],
      [{ type: "capsule", radius: 0.2, height: 1 }, sphere(0.2) + ngon(0.2)],
    ] satisfies [IAutoMoviePrimitiveShape, number][]) {
      const mesh = AutoMovieEngineGeometry.tessellate(shape);
      assert.ok(watertight(mesh), `${shape.type} watertight`);
      assert.ok(agrees(mesh), `${shape.type} winding`);
      assert.ok(nclose(volume(mesh), expected, 1e-12), `${shape.type} volume`);
      const normals = mesh.normals;
      assert.ok(normals.length > 0, `${shape.type} normals`);
      for (let i = 0; i < normals.length; i += 3)
        assert.ok(
          nclose(Math.hypot(normals[i]!, normals[i + 1]!, normals[i + 2]!), 1, 1e-9),
          `${shape.type} unit normal at ${i / 3}`,
        );
      if (shape.type === "capsule") {
        const positions = mesh.positions;
        for (let i = 0; i < positions.length; i += 3) {
          const axialGap = Math.max(0, Math.abs(positions[i + 1]!) - 0.5);
          const distance = Math.hypot(positions[i]!, axialGap, positions[i + 2]!);
          assert.ok(nclose(distance, 0.2, 1e-12), "capsule swept sphere");
        }
      }
      if (shape.type === "cone") {
        const slant = -0.3 / Math.hypot(1, 0.3);
        for (let i = 0; i < 2 * (SEGMENTS + 1); ++i)
          assert.ok(nclose(normals[3 * i + 1]!, slant, 1e-9), "cone slant");
      }
    }
    const plane = AutoMovieEngineGeometry.tessellate({
      type: "plane",
      width: 2,
      depth: 3,
    });
    assert.ok(agrees(plane), "plane winding");
    assert.ok(nclose(volume(plane), 0, 1e-12), "plane volume");
  });
});
