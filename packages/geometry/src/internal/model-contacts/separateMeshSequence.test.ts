import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh } from "@automovie/interface";

import { separateMeshSequence } from "./separateMeshSequence";

describe("separateMeshSequence", () => {
  test("mesh sequence separates overlapping members along the authored axis and leaves other axes intact", (): void => {
  function plane(z: number, x: number = 0): IAutoMovieMesh {
    return {
      positions: [x - 1, -1, z, x + 1, -1, z, x, 1, z],
      indices: [0, 1, 2],
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
      uvs: null,
      skin: null,
    };
  }

  for (const [axis, depth] of [
    ["x", 0],
    ["y", 1],
    ["z", 2],
  ] satisfies ["x" | "y" | "z", number][]) {
    const meshes: IAutoMovieMesh[] = [0, -1, 1].map(
      (z: number): IAutoMovieMesh => {
        const mesh: IAutoMovieMesh = plane(z);
        const p: ArrayLike<number> = mesh.positions;
        mesh.positions = [0, 1, 2].flatMap((i: number): number[] => {
          const [u, v, d] = [p[3 * i]!, p[3 * i + 1]!, p[3 * i + 2]!];
          return axis === "x"
            ? [d, u, v]
            : axis === "y"
              ? [v, d, u]
              : [u, v, d];
        });
        return mesh;
      },
    );
    const before: string = JSON.stringify(meshes);
    const result: IAutoMovieMesh[] =
      separateMeshSequence(meshes, axis, 0.2);
    assert.deepStrictEqual(
      JSON.stringify(meshes),
      before,
      `${axis} input kept`,
    );
    [-0.6, -0.4, 1.6].forEach((target: number, j: number): void => {
      const out: IAutoMovieMesh = result[j]!;
      assert(
        out.positions.every((v: number, i: number): boolean =>
          i % 3 === depth
            ? Math.abs(v - target) < 1e-12
            : v === meshes[j]!.positions[i],
        ),
        `${axis}/${j} placed`,
      );
      assert.deepStrictEqual(
        out.normals,
        meshes[j]!.normals,
        `${axis}/${j} normals`,
      );
      assert(
        out !== meshes[j] && out.positions !== meshes[j]!.positions,
        `${axis}/${j} owned`,
      );
    });
  }

  const apart: IAutoMovieMesh[] = separateMeshSequence(
    [plane(0), plane(-20, 10), plane(-1)],
    "z",
    0.2,
  );
  assert(
    Math.abs(apart[2]!.positions[2]! - apart[0]!.positions[2]! - 0.2) < 1e-12,
    "first and last",
  );

  const clear: IAutoMovieMesh[] = [plane(0), plane(1)];
  assert.deepStrictEqual(
    separateMeshSequence(clear, "z"),
    clear,
    "separated",
  );
  assert.deepStrictEqual(
    separateMeshSequence([clear[0]!], "z"),
    [clear[0]!],
    "single",
  );
  assert.deepStrictEqual(
    separateMeshSequence([], "z"),
    [],
    "empty",
  );
  const vast: IAutoMovieMesh = {
    ...plane(5),
    positions: [-1e200, -1e200, 5, 1e200, -1e200, 5, 0, 1e200, 5],
  };
  assert.deepStrictEqual(
    separateMeshSequence([plane(0), vast], "z"),
    [plane(0), vast],
    "vast",
  );

  for (const [label, run, message] of [
    [
      "gap -1",
      (): unknown => separateMeshSequence([], "z", -1),
      "clearance",
    ],
    [
      "malformed",
      (): unknown =>
        separateMeshSequence(
          [{ ...plane(0), positions: [0] }],
          "z",
        ),
      "triangle buffers",
    ],
    [
      "travel",
      (): unknown =>
        separateMeshSequence(
          [plane(0), plane(-1e308)],
          "z",
          1e308,
        ),
      "translation",
    ],
    [
      "positions",
      (): unknown =>
        separateMeshSequence(
          [plane(0), plane(-1e308), plane(1.7e308, 10)],
          "z",
        ),
      "positions",
    ],
  ] satisfies [string, () => unknown, string][])
    assert.throws(run, new RegExp(message), label);
  });

  test("prunes transversely disjoint and already-separated pairs without calling measureMeshClearance", (): void => {
    const count: number = 12;
    let reads: number = 0;
    const meshes: IAutoMovieMesh[] = Array.from({ length: count }, (_, i) => {
      const x: number = i * 10;
      const positions: number[] = [x - 1, -1, 0, x + 1, -1, 0, x, 1, 0];
      Object.defineProperty(positions, 0, {
        get(): number {
          ++reads;
          return x - 1;
        },
      });
      return {
        positions,
        indices: [0, 1, 2],
        normals: null,
        uvs: null,
        skin: null,
      };
    });
    const out: IAutoMovieMesh[] = separateMeshSequence(meshes, "z", 0.5);
    assert.equal(out.length, count);
    for (let i: number = 0; i < count; ++i)
      assert.equal(out[i]!.positions[2], 0);
    // Old separateMeshSequence called measureMeshClearance on all 12*11/2 = 66 side-by-side pairs (> 150 reads);
    // 2D transverse AABB pruning reads positions[0] only O(count) times (bounds + structuredClone = 24 reads).
    assert.ok(reads <= 3 * count, `expected <= ${3 * count} positions[0] reads, got ${reads}`);
  });

  test("preserves exact travel across interleaved overlapping lanes under transverse sweep-and-prune", (): void => {
    const make = (x: number, y: number, z: number): IAutoMovieMesh => ({
      positions: [x - 0.5, y - 0.5, z, x + 0.5, y - 0.5, z, x, y + 0.5, z],
      indices: [0, 1, 2],
      normals: null,
      uvs: null,
      skin: null,
    });
    // Interleave three lanes along both u and v (spaced along y so v-sweep is chosen too),
    // with out-of-order z depths forcing cumulative travel updates in exact earlier order.
    const meshes: IAutoMovieMesh[] = [
      make(0, 20, 0),
      make(0, 0, 0),
      make(0, 10, 0),
      make(0, 20, -1),
      make(0, 0, -2),
      make(0, 10, 0.5),
      make(0, 20, -1.5),
    ];
    const separated: IAutoMovieMesh[] = separateMeshSequence(meshes, "z", 0.5);
    // Lane 0 (y=20): indices 0 (z=0), 3 (z=-1), 6 (z=-1.5)
    // Lane 1 (y=0): indices 1 (z=0), 4 (z=-2)
    // Lane 2 (y=10): indices 2 (z=0), 5 (z=0.5)
    // Travel: t[0]=0, t[1]=0, t[2]=0, t[3]=1.5, t[4]=2.5, t[5]=2.5 (unchanged, 0.5+2.5 >= 0+0.5), t[6]=max(2.5, 0+2.0, 1.5+1.0)=2.5
    // travel = [0, 0, 0, 1.5, 2.5, 2.5, 2.5], centre = 1.25 => z_out = z_in + travel - 1.25.
    const expectedZ: number[] = [-1.25, -1.25, -1.25, -0.75, -0.75, 1.75, -0.25];
    for (let i: number = 0; i < meshes.length; ++i)
      assert.ok(
        Math.abs(separated[i]!.positions[2]! - expectedZ[i]!) < 1e-12,
        `index ${i}: expected z=${expectedZ[i]}, got ${separated[i]!.positions[2]}`,
      );
  });
});
