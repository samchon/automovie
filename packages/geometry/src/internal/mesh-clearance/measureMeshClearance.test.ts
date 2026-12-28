import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh, IAutoMovieMeshClearanceWitness } from "@automovie/interface";

import { measureMeshClearance } from "./measureMeshClearance";

type Gap = { triangle: number; minimum: number };

function mesh(points: number[][], indices: number[] | null = null): IAutoMovieMesh {
  return { positions: points.flat(), indices, normals: null, uvs: null, skin: null };
}

function reads(label: string, gaps: Gap[], expected: number[]): void {
  assert(
    gaps.length === expected.length && gaps.every((g: Gap, i: number): boolean => Math.abs(g.minimum - expected[i]!) < 1e-12),
    `${label}: ${JSON.stringify(gaps)}`,
  );
}

describe("measureMeshClearance", () => {
  test("finds directional gaps in every axis and ignores empty or parallel inputs", () => {
    const front: IAutoMovieMesh = mesh([
      [-2, -1, 0],
      [2, -1, 0],
      [0, 2, 0],
    ]);
    const back: IAutoMovieMesh = mesh([
      [-2, 1, 1],
      [0, -2, 1],
      [2, 1, 1],
    ]);
    const before: string = JSON.stringify([front, back]);
    // The back plane z = x under the front plane z = 0 is highest at x = 4/3,
    // where the overlap's corner on the front's edge y = -1 sits.
    const sloped: IAutoMovieMesh = {
      ...back,
      positions: back.positions.map((v: number, i: number): number => (i % 3 === 2 ? back.positions[i - 2]! : v)),
    };
    reads("crossed edge", measureMeshClearance(front, sloped, "z"), [-4 / 3]);
    for (const axis of ["x", "y", "z"] satisfies ("x" | "y" | "z")[]) {
      const permute = (m: IAutoMovieMesh, lift: number): number[][] =>
        [0, 1, 2].map((i: number): number[] => {
          const u: number = m.positions[3 * i]!;
          const v: number = m.positions[3 * i + 1]!;
          const d: number = m.positions[3 * i + 2]!;
          return axis === "x" ? [d + lift, u, v] : axis === "y" ? [v, d + lift, u] : [u, v, d + lift];
        });
      for (const lift of [0, 1, 2])
        for (const indices of [null, [2, 1, 0]])
          reads(`${axis} lift ${lift}`, measureMeshClearance(mesh(permute(front, lift), indices), mesh(permute(back, 0), indices), axis), [lift - 1]);
    }
    assert.equal(JSON.stringify([front, back]), before, "inputs kept");
    assert.deepEqual(measureMeshClearance(front, mesh([]), "z"), []);
    assert.deepEqual(measureMeshClearance(mesh([]), back, "z"), []);
    for (const [dx, dy] of [
      [10, 0],
      [0, 10],
      [0, -10],
      [-10, 0],
    ])
      assert.deepEqual(
        measureMeshClearance(front, { ...back, positions: back.positions.map((v: number, i: number): number => v + [dx!, dy!, 0][i % 3]!) }, "z"),
        [],
        `aside ${dx},${dy}`,
      );
    const parallel: IAutoMovieMesh = mesh([
      [0, 0, 0],
      [1, 0, 0],
      [0, 0, 1],
    ]);
    assert.deepEqual(measureMeshClearance(parallel, back, "z"), []);
    assert.deepEqual(measureMeshClearance(front, parallel, "z"), []);
  });

  test("finds the same gaps with separated and coincident projection bounds", () => {
    const patch = (x: number, y: number, z: number): number[][] => [
      [x, y, z],
      [x + 1, y, z],
      [x, y + 1, z],
    ];
    for (const spread of [0, 1]) {
      const at = (i: number, z: number): number[][] => patch(spread === 0 ? 4 * i : 0, spread === 1 ? 4 * i : 0, z);
      const patches: number[][][] = Array.from({ length: 13 }, (_: unknown, k: number): number[][] => at(k - 6, k - 6 + 10));
      const population: IAutoMovieMesh = mesh(patches.flat());
      // Patch i sits at height i + 10 under its copy at 30.
      for (let i: number = -6; i <= 6; i++) reads(`${spread} patch ${i}`, measureMeshClearance(mesh(at(i, 30)), population, "z"), [20 - i]);
      assert.deepEqual(measureMeshClearance(mesh(patch(2, 2, 30)), population, "z"), []);
      // Touching patch 0 at its corner (1, 0) only.
      reads("vertex contact", measureMeshClearance(mesh(patch(1, 0, 30)), population, "z"), [20]);
      // The highest patch (6, at 16) owns the minimum under an enclosing triangle.
      const enclosing: IAutoMovieMesh = mesh([
        [-100, -100, 30],
        [100, -100, 30],
        [0, 100, 30],
      ]);
      for (const resident of [population, mesh([...patches].reverse().flat())]) reads("enclosing", measureMeshClearance(enclosing, resident, "z"), [14]);
    }
  });

  test("reports every clipped corner to the visitor with its front weights", () => {
    const unit: IAutoMovieMesh = mesh([
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
    ]);
    const lifted: IAutoMovieMesh = mesh([
      [0, 0, 0.5],
      [1, 0, 0.5],
      [0, 1, 0.5],
    ]);
    const witnesses: IAutoMovieMeshClearanceWitness[] = [];
    reads("lifted", measureMeshClearance(lifted, unit, "z", (w: IAutoMovieMeshClearanceWitness): void => void witnesses.push(w)), [0.5]);
    assert.ok(witnesses.length >= 3);
    for (const w of witnesses) {
      assert.deepEqual([w.triangle, w.backTriangle, w.vertices], [0, 0, [0, 1, 2]]);
      assert.ok(Math.abs(w.weights[0]! + w.weights[1]! + w.weights[2]! - 1) <= 1e-15);
      assert.equal(w.gap, 0.5);
    }
  });

  test("reads a tilted lid along its own normal", () => {
    // A lid 0.2 m above its seat, both turned about X so that their normal is (0, 0.6, 0.8).
    const turn = ([x, y, z]: number[], lift: number): number[] => [x!, 0.8 * y! + 0.6 * (z! + lift), -0.6 * y! + 0.8 * (z! + lift)];
    const corners: number[][] = [[0, 0, 0], [2, 0, 0], [0, 2, 0]];
    const seat: IAutoMovieMesh = mesh(corners.map((c) => turn(c, 0)));
    const lid: IAutoMovieMesh = mesh(corners.map((c) => turn(c, 0.2)));
    reads("tilted", measureMeshClearance(lid, seat, { x: 0, y: 6, z: 8 }), [0.2]);
    reads("reversed", measureMeshClearance(seat, lid, { x: 0, y: 6, z: 8 }), [-0.2]);
  });

  test("keeps zero clearance and refuses malformed or unrepresentable mesh bounds", () => {
    const unit: IAutoMovieMesh = mesh(
      [
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
      ],
      [0, 1, 2],
    );
    reads("contact", measureMeshClearance(unit, unit, "z"), [0]);
    for (const bad of [
      { ...unit, positions: [0, 0] },
      { ...unit, indices: [0, 1] },
      { ...unit, indices: [0, 1, 3] },
      { ...unit, indices: [0, 1, -1] },
    ])
      assert.throws(() => measureMeshClearance(bad, unit, "z"), /triangle buffers/);
    const scaled = (f: (v: number, i: number) => number): IAutoMovieMesh => ({ ...unit, positions: unit.positions.map(f) });
    assert.throws(() => measureMeshClearance({ ...unit, positions: [0, 0, 0, 1e308, 0, 0, 0, 1e308, 0] }, unit, "z"), /projected area/);
    assert.throws(
      () =>
        measureMeshClearance(
          scaled((v: number, i: number): number => (i % 3 === 2 ? 1e308 : v)),
          scaled((v: number, i: number): number => (i % 3 === 2 ? -1e308 : v)),
          "z",
        ),
      /arithmetic must remain finite/,
    );
    assert.throws(
      () =>
        measureMeshClearance(
          { ...unit, positions: [-1e308, 0, 0, 0, 0, 0, -1e308, 1e-308, 0] },
          { ...unit, positions: [0, 0, 0, 1e308, 0, 0, 1e308, 1e-308, 0] },
          "z",
        ),
      /clipping/,
    );
  });

  test("refuses projected area and clipping terms whose equal infinities cancel to NaN", () => {
    const unitFront: IAutoMovieMesh = mesh([
      [0, 0, 1],
      [1, 1, 1],
      [1, 2, 1],
    ]);
    const unitBack: IAutoMovieMesh = mesh([
      [0, 0, 0],
      [1, 1, 0],
      [1, 2, 0],
    ]);
    reads("unit control", measureMeshClearance(unitFront, unitBack, "z"), [1]);

    // (1e200)*(2e200) - (1e200)*(1e200) evaluates Infinity - Infinity = NaN.
    const hugeFront: IAutoMovieMesh = mesh([
      [0, 0, 1],
      [1e200, 1e200, 1],
      [1e200, 2e200, 1],
    ]);
    const hugeBack: IAutoMovieMesh = mesh([
      [0, 0, 0],
      [1e200, 1e200, 0],
      [1e200, 2e200, 0],
    ]);
    assert.throws(() => measureMeshClearance(hugeFront, hugeBack, "z"), /projected area/);

    // Finite projected areas (1e200 and 1e300), but clipping computes 1e150*1e200 - 1e150*1e200 = NaN.
    const clipFront: IAutoMovieMesh = mesh([
      [0, 0, 1],
      [1e200, 1e200, 1],
      [0, 1, 1],
    ]);
    const clipBack: IAutoMovieMesh = mesh([
      [0, 0, 0],
      [1e150, 1e150, 0],
      [0, 1e150, 0],
    ]);
    assert.throws(() => measureMeshClearance(clipFront, clipBack, "z"), /clipping/);
  });

  test("measures clearance across overlapping 20x20 triangulated sheets", () => {
    function sheet(cols: number, rows: number, z: number, shift: number): IAutoMovieMesh {
      const positions: number[] = [];
      const indices: number[] = [];
      for (let r: number = 0; r <= rows; ++r)
        for (let c: number = 0; c <= cols; ++c)
          positions.push(c + shift, r + shift, z);
      const stride: number = cols + 1;
      for (let r: number = 0; r < rows; ++r) {
        for (let c: number = 0; c < cols; ++c) {
          const i00: number = r * stride + c;
          const i10: number = i00 + 1;
          const i01: number = i00 + stride;
          const i11: number = i01 + 1;
          indices.push(i00, i10, i11, i00, i11, i01);
        }
      }
      return { positions, indices, normals: null, uvs: null, skin: null };
    }
    const front: IAutoMovieMesh = sheet(20, 20, 0.75, 0.25);
    const back: IAutoMovieMesh = sheet(20, 20, 0.25, 0);
    const gaps: Gap[] = measureMeshClearance(front, back, "z");
    assert.equal(gaps.length, 800);
    for (const g of gaps) assert.ok(Math.abs(g.minimum - 0.5) < 1e-12);
  });
});
