import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh } from "@automovie/interface";

import { minimizeMeshClearance } from "./minimizeMeshClearance";

const triangle = (z: number): IAutoMovieMesh => ({
  positions: [0, 0, z, 1, 0, z, 0, 1, z],
  normals: null,
  uvs: null,
  indices: null,
  skin: null,
});

describe("minimizeMeshClearance", () => {
  test("moves nothing when every gap already meets the clearance", () => {
    assert.deepEqual(minimizeMeshClearance(triangle(0.5), triangle(0), "z", 0.5), { success: true, value: [] });
    assert.deepEqual(minimizeMeshClearance(triangle(0), triangle(0), "z"), { success: true, value: [] });
  });

  test("lifts each corner of a coincident triangle by the whole deficit", () => {
    // Every corner is itself a clipped witness with weight 1, so each needs the
    // full deficit 0.25 and no corner may exceed it.
    const result = minimizeMeshClearance(triangle(0), triangle(0), "z", 0.25);
    assert.ok(result.success);
    const moved: { vertex: number; distance: number }[] = result.value;
    assert.deepEqual(
      moved.map((m: { vertex: number }): number => m.vertex),
      [0, 1, 2],
    );
    for (const m of moved) assert.ok(Math.abs(m.distance - 0.25) <= 1e-6, `${m.vertex}: ${m.distance}`);
  });

  test("takes a negative clearance as none and tells it", () => {
    const result = minimizeMeshClearance(triangle(-0.25), triangle(0), "z", -1);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ path, value }) => [path, value]), [["$input.clearance", -1]]);
    assert.deepEqual(result.value?.map(({ vertex }) => vertex), [0, 1, 2]);
    for (const { distance } of result.value ?? []) assert.ok(Math.abs(distance - 0.25) <= 1e-6, `${distance}`);
  });

  test("weighs only the triangles that meet a moving vertex", () => {
    // One triangle over the seat, one beside it on an edge, and one far from both.
    const flat: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 5, 5, 0, 6, 5, 0, 5, 6, 0];
    /** How often each vertex is read, and the travel. */
    const run = (clearance: number): { reads: number[]; moved: number[] } => {
      const reads: number[] = [0, 0, 0, 0, 0, 0, 0];
      const front: IAutoMovieMesh = {
        ...triangle(0),
        positions: new Proxy(flat, {
          get: (target: number[], key: string | symbol): unknown => {
            const at: number = typeof key === "string" ? Number(key) : -1;
            if (at >= 0 && at < flat.length) ++reads[Math.floor(at / 3)];
            return Reflect.get(target, key);
          },
        }),
        indices: [0, 1, 2, 1, 3, 2, 4, 5, 6],
      };
      const seat: IAutoMovieMesh = { ...triangle(0), positions: [0, 0, 0, 0.5, 0, 0, 0, 0.5, 0] };
      const result = minimizeMeshClearance(front, seat, "z", clearance);
      assert.ok(result.success);
      return { reads, moved: result.value.map(({ vertex }): number => vertex) };
    };
    const measured: { reads: number[]; moved: number[] } = run(0);
    const moved: { reads: number[]; moved: number[] } = run(0.25);
    assert.deepEqual([measured.moved, moved.moved], [[], [0, 1, 2]]);
    const extra: number[] = moved.reads.map((count: number, vertex: number): number => count - measured.reads[vertex]!);
    assert.deepEqual(extra.slice(4), [0, 0, 0]);
    // The neighbour does not come too near itself, but it shares two vertices that travel.
    assert.ok(extra[3]! > 0, `${extra}`);
  });

  test("has nothing to give for a mesh without whole triangles", () => {
    const result = minimizeMeshClearance({ ...triangle(0), indices: [0, 1] }, triangle(0), "z", 0.25);
    assert.equal(result.success, false);
    assert.equal(result.value, null);
  });
});
