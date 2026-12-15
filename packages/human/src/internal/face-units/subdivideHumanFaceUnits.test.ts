import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanFaceUnits } from "./IHumanFaceUnits";
import type { IHumanFaceUnitsSubdivision } from "./IHumanFaceUnitsSubdivision";
import { subdivideHumanFaceUnits } from "./subdivideHumanFaceUnits";

/** A flat `n` by `n` grid of quads, spacing `h`, in the plane z = 0. */
const grid = (n: number, h: number): IHumanFaceUnits => {
  const count: number = (n + 1) * (n + 1);
  const positions: number[] = [];
  for (let i: number = 0; i <= n; ++i)
    for (let j: number = 0; j <= n; ++j) positions.push(i * h, j * h, 0);
  const polygons: number[] = [];
  const polygonStarts: number[] = [0];
  for (let i: number = 0; i < n; ++i)
    for (let j: number = 0; j < n; ++j) {
      const at = (a: number, b: number): number => a * (n + 1) + b;
      polygons.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
      polygonStarts.push(polygons.length);
    }
  return {
    vertexCount: count,
    teethStart: count,
    positions: Float32Array.from(positions),
    polygons: Uint16Array.from(polygons),
    polygonStarts: Uint32Array.from(polygonStarts),
    flags: new Uint8Array(count),
    head: new Float32Array(count).fill(1),
    jaw: new Float32Array(count),
    upperLid: new Float32Array(count),
    lowerLid: new Float32Array(count),
    landmarks: new Map(),
    targets: [],
  };
};

const N: number = 6;
// A power of two, exact in the region's float32 positions.
const H: number = 1 / 256;
const UNITS: IHumanFaceUnits = grid(N, H);
const LEVELS: number = 2;
const SUBDIVISION: IHumanFaceUnitsSubdivision = subdivideHumanFaceUnits(
  UNITS,
  Float64Array.from(UNITS.positions),
  LEVELS,
);

describe("subdivideHumanFaceUnits", (): void => {
  test("every stencil's weights sum to one", (): void => {
    for (let v: number = 0; v < SUBDIVISION.vertexCount; ++v) {
      let total: number = 0;
      for (
        let k: number = SUBDIVISION.stencilStarts[v]!;
        k < SUBDIVISION.stencilStarts[v + 1]!;
        ++k
      )
        total += SUBDIVISION.stencilWeights[k]!;
      assert.ok(Math.abs(total - 1) <= 1e-12, `vertex ${v} sums to ${total}`);
    }
  });

  test("a flat regular grid subdivides into the grid of a quarter its spacing", (): void => {
    const fine: number = H / 2 ** LEVELS;
    const cells: number = N * 2 ** LEVELS;
    const extent: number = N * H;
    assert.equal(SUBDIVISION.vertexCount, (cells + 1) * (cells + 1));
    assert.equal(SUBDIVISION.quads.length, 4 * cells * cells);
    for (let v: number = 0; v < SUBDIVISION.vertexCount; ++v) {
      const [x, y, z] = SUBDIVISION.positions.subarray(3 * v, 3 * v + 3);
      assert.ok(Math.abs(z!) <= 1e-15, `vertex ${v} leaves the plane`);
      // The boundary rule rounds the grid's corners, each level within one
      // more ring of them. Elsewhere it keeps a border vertex on its straight
      // border, and the interior rule keeps a regular vertex where it is.
      const corner: boolean =
        Math.min(x!, extent - x!) < 2 * H && Math.min(y!, extent - y!) < 2 * H;
      if (corner) continue;
      assert.ok(
        Math.abs(x! / fine - Math.round(x! / fine)) <= 1e-9 &&
          Math.abs(y! / fine - Math.round(y! / fine)) <= 1e-9,
        `vertex ${v} at ${x}, ${y} is off the fine grid`,
      );
    }
  });

  test("a border vertex depends only on the border's own vertices", (): void => {
    const border = (u: number): boolean => {
      const i: number = Math.floor(u / (N + 1));
      const j: number = u % (N + 1);
      return i === 0 || j === 0 || i === N || j === N;
    };
    const extent: number = N * H;
    for (let v: number = 0; v < SUBDIVISION.vertexCount; ++v) {
      const [x, y] = SUBDIVISION.positions.subarray(3 * v, 3 * v + 2);
      const onBorder: boolean =
        Math.abs(x!) <= 1e-12 ||
        Math.abs(y!) <= 1e-12 ||
        Math.abs(x! - extent) <= 1e-12 ||
        Math.abs(y! - extent) <= 1e-12;
      if (!onBorder) continue;
      for (
        let k: number = SUBDIVISION.stencilStarts[v]!;
        k < SUBDIVISION.stencilStarts[v + 1]!;
        ++k
      )
        assert.ok(
          border(SUBDIVISION.stencilSources[k]!),
          `border vertex ${v} reads interior vertex ${SUBDIVISION.stencilSources[k]}`,
        );
    }
  });

  test("reuses cached static topology across distinct warped buffers without aliasing positions", (): void => {
    const shifted: Float64Array = Float64Array.from(
      UNITS.positions,
      (value: number, idx: number): number =>
        2 * value + (idx % 3 === 0 ? 0.5 : idx % 3 === 1 ? -0.25 : 0.125),
    );
    const second: IHumanFaceUnitsSubdivision = subdivideHumanFaceUnits(
      UNITS,
      shifted,
      LEVELS,
    );
    assert.notEqual(second.positions, SUBDIVISION.positions);
    assert.equal(second.vertexCount, SUBDIVISION.vertexCount);
    assert.deepEqual(second.quads, SUBDIVISION.quads);
    assert.deepEqual(second.stencilStarts, SUBDIVISION.stencilStarts);
    for (let v: number = 0; v < second.vertexCount; ++v) {
      const o: number = 3 * v;
      assert.ok(
        Math.abs(second.positions[o]! - (2 * SUBDIVISION.positions[o]! + 0.5)) <= 1e-12,
      );
      assert.ok(
        Math.abs(second.positions[o + 1]! - (2 * SUBDIVISION.positions[o + 1]! - 0.25)) <= 1e-12,
      );
      assert.ok(
        Math.abs(second.positions[o + 2]! - (2 * SUBDIVISION.positions[o + 2]! + 0.125)) <= 1e-12,
      );
    }
    const zeroLevel: IHumanFaceUnitsSubdivision = subdivideHumanFaceUnits(
      UNITS,
      Float64Array.from(UNITS.positions),
      0,
    );
    assert.equal(zeroLevel.vertexCount, UNITS.vertexCount);
    assert.equal(zeroLevel.quads.length, 4 * N * N);
  });

  test("work-count guard: WeakMap stencil cache skips polygon topology rebuild on repeated units and rebuilds on distinct units", (): void => {
    let polygonReads: number = 0;
    function trackedUnits(source: IHumanFaceUnits): IHumanFaceUnits {
      return {
        ...source,
        get polygons(): Uint16Array {
          ++polygonReads;
          return source.polygons;
        },
      };
    }

    const firstUnits: IHumanFaceUnits = trackedUnits(grid(4, H));
    const warpedA: Float64Array = Float64Array.from(firstUnits.positions);
    const warpedB: Float64Array = Float64Array.from(
      firstUnits.positions,
      (v: number, i: number): number => v + (i % 3 === 0 ? 0.1 : -0.05),
    );
    const subA: IHumanFaceUnitsSubdivision = subdivideHumanFaceUnits(
      firstUnits,
      warpedA,
      LEVELS,
    );
    const readsAfterCold: number = polygonReads;
    assert.ok(readsAfterCold > 0);

    // Repeated call on the same units object with changed warped coordinates
    // must hit the static stencil cache without touching source polygons again.
    const subB: IHumanFaceUnitsSubdivision = subdivideHumanFaceUnits(
      firstUnits,
      warpedB,
      LEVELS,
    );
    assert.equal(polygonReads, readsAfterCold);
    assert.ok(Math.abs(subB.positions[0]! - (subA.positions[0]! + 0.1)) <= 1e-12);

    // Interleaved level switch (0 then back to LEVELS) caches each level independently
    // and reverts exact positions when warpedA is supplied again.
    subdivideHumanFaceUnits(firstUnits, warpedA, 0);
    const readsAfterLevel0: number = polygonReads;
    const subARepeat: IHumanFaceUnitsSubdivision = subdivideHumanFaceUnits(
      firstUnits,
      warpedA,
      LEVELS,
    );
    assert.equal(polygonReads, readsAfterLevel0);
    for (let i: number = 0; i < subA.positions.length; ++i)
      assert.ok(Math.abs(subARepeat.positions[i]! - subA.positions[i]!) <= 1e-12);

    // A distinct units instance must rebuild its own stencil without stale reuse.
    const secondUnits: IHumanFaceUnits = trackedUnits(grid(4, H));
    subdivideHumanFaceUnits(
      secondUnits,
      Float64Array.from(secondUnits.positions),
      LEVELS,
    );
    assert.ok(polygonReads > readsAfterLevel0);
  });
});
