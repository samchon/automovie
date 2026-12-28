import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

import type { ISweepMeshRing } from "./ISweepMeshRing";
import { flatWalls } from "./flatWalls";

/** A unit square ring, counter-clockwise from +z, raised to `z`. */
function square(z: number, along: number): ISweepMeshRing {
  const plan: { x: number; y: number }[] = [
    { x: 0.5, y: -0.5 },
    { x: 0.5, y: 0.5 },
    { x: -0.5, y: 0.5 },
    { x: -0.5, y: -0.5 },
  ];
  return {
    frame: {
      origin: { x: 0, y: 0, z },
      x: { x: 1, y: 0, z: 0 },
      y: { x: 0, y: 1, z: 0 },
      normal: { x: 0, y: 0, z: 1 },
    },
    along,
    winding: [1],
    plan: {
      points: plan,
      sourceIndices: [0, 1, 2, 3],
      rings: [{ start: 0, count: 4 }],
      area: 1,
    },
    points: plan.map(
      (p: { x: number; y: number }): IAutoMovieVector3 => ({ x: p.x, y: p.y, z }),
    ),
  };
}

describe("flatWalls", () => {
  test("gives each wall triangle its own corners, metric UVs and outward plane normal", () => {
    const mesh: IAutoMovieMesh = flatWalls([square(0, 0), square(2, 2)]);
    // Four sides, one leg, two triangles each.
    assert.equal(mesh.positions.length, 3 * 24);
    assert.deepEqual(
      mesh.indices,
      Array.from({ length: 24 }, (_: unknown, i: number): number => i),
    );
    assert.equal(mesh.skin, null);
    // The first side spans x = 0.5 from y = -0.5 to 0.5: far head, near head,
    // near tail, then far head, near tail, far tail.
    assert.deepEqual(
      mesh.positions.slice(0, 18),
      [0.5, -0.5, 2, 0.5, -0.5, 0, 0.5, 0.5, 0, 0.5, -0.5, 2, 0.5, 0.5, 0, 0.5, 0.5, 2],
    );
    assert.deepEqual(mesh.uvs!.slice(0, 12), [0, 2, 0, 0, 1, 0, 0, 2, 1, 0, 1, 2]);
    // The last side ends where the ring closes, three metres around.
    assert.deepEqual(mesh.uvs!.slice(36, 48), [3, 2, 3, 0, 4, 0, 3, 2, 4, 0, 4, 2]);
    const outward: number[][] = [
      [1, 0, 0],
      [0, 1, 0],
      [-1, 0, 0],
      [0, -1, 0],
    ];
    for (let v: number = 0; v < 24; ++v)
      assert.deepEqual(
        // Adding zero folds a negative zero into zero.
        mesh.normals!.slice(3 * v, 3 * v + 3).map((n: number): number => n + 0),
        outward[Math.floor(v / 6)],
        `vertex ${v}`,
      );
  });

  test("walls each leg between consecutive rings", () => {
    const mesh: IAutoMovieMesh = flatWalls([
      square(0, 0),
      square(1, 1),
      square(3, 3),
    ]);
    assert.equal(mesh.positions.length, 3 * 48);
    // The second leg follows the first leg's 24 corners and starts at its
    // far ring, z = 3.
    assert.deepEqual(mesh.positions.slice(3 * 24, 3 * 25), [0.5, -0.5, 3]);
    assert.deepEqual(mesh.uvs!.slice(2 * 24, 2 * 25), [0, 3]);
  });

  test("measures each interior ring's perimeter once across consecutive legs", () => {
    const rawRings: ISweepMeshRing[] = Array.from({ length: 12 }, (_, k) => square(k, k));
    let planReads: number = 0;
    const countedRings: ISweepMeshRing[] = rawRings.map((ring) => ({
      ...ring,
      plan: {
        ...ring.plan,
        points: new Proxy(ring.plan.points, {
          get: (target, key) => {
            if (typeof key === "string" && key !== "length") ++planReads;
            return Reflect.get(target, key, target) as unknown;
          },
        }),
      },
    }));
    const mesh: IAutoMovieMesh = flatWalls(countedRings);
    assert.equal(mesh.positions.length, 3 * 11 * 24);
    assert.deepEqual(mesh.uvs!.slice(0, 12), [0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1]);
    assert.deepEqual(mesh.uvs!.slice(mesh.uvs!.length - 12), [3, 11, 3, 10, 4, 10, 3, 11, 4, 10, 4, 11]);
    // Pre-fix measured both near and far rings on every leg (352 plan.points reads for 11 legs).
    assert.ok(planReads <= 220, `expected <= 220 plan.points reads (single perimeter pass per ring), got ${planReads}`);
  });
});
