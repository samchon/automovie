import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { bindHumanFaceUnits } from "./bindHumanFaceUnits";
import type { IHumanFaceUnits } from "./IHumanFaceUnits";
import type { IHumanFaceUnitsBinding } from "./IHumanFaceUnitsBinding";
import type { IHumanFaceUnitsSubdivision } from "./IHumanFaceUnitsSubdivision";
import { subdivideHumanFaceUnits } from "./subdivideHumanFaceUnits";

// Two orthonormal directions spanning a plane tilted against every axis,
// from the Pythagorean triples (3, 4, 5) and (5, 12, 13).
const E1: readonly number[] = [3 / 5, 0, 4 / 5];
const E2: readonly number[] = [
  (-4 / 5) * (5 / 13),
  12 / 13,
  (3 / 5) * (5 / 13),
];
const NORMAL: readonly number[] = [
  E1[1]! * E2[2]! - E1[2]! * E2[1]!,
  E1[2]! * E2[0]! - E1[0]! * E2[2]!,
  E1[0]! * E2[1]! - E1[1]! * E2[0]!,
];
// Every coordinate stays below 2^-4 m, where float32 rounds the region's
// positions by at most 2^-28 m, about 3.7 nm.
const ORIGIN: readonly number[] = [0.01, 0.005, -0.008];

/** A point `a` along E1 and `b` along E2 from ORIGIN, then `h` along the normal. */
function place(a: number, b: number, h: number): number[] {
  return [0, 1, 2].map(
    (k: number): number =>
      ORIGIN[k]! + a * E1[k]! + b * E2[k]! + h * NORMAL[k]!,
  );
}

/** A flat `n` by `n` grid of quads of spacing `spacing` metres, every vertex moved by one target. */
function plane(n: number, spacing: number): IHumanFaceUnits {
  const count: number = (n + 1) * (n + 1);
  const positions: number[] = [];
  for (let i: number = 0; i <= n; ++i)
    for (let j: number = 0; j <= n; ++j)
      positions.push(...place(i * spacing, j * spacing, 0));
  const polygons: number[] = [];
  const polygonStarts: number[] = [0];
  const at = (a: number, b: number): number => a * (n + 1) + b;
  for (let i: number = 0; i < n; ++i)
    for (let j: number = 0; j < n; ++j) {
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
    targets: [
      {
        name: "all",
        pack: "faceunits01",
        indices: Uint16Array.from({ length: count }, (_, v: number): number => v),
        deltas: new Float32Array(3 * count).fill(0.001),
      },
    ],
  };
}

describe("bindHumanFaceUnits", (): void => {
  /**
   * Bind points above and beside a flat, uniformly subdivided region.
   */
  test.each([0.0002, 0.002])(
    "reproduces the foot point of a point %s m off a planar region",
    (height: number): void => {
      const n: number = 10;
      const spacing: number = 0.003;
      const units: IHumanFaceUnits = plane(n, spacing);
      const subdivision: IHumanFaceUnitsSubdivision = subdivideHumanFaceUnits(
        units,
        Float64Array.from(units.positions),
        2,
      );
      // Interior points at least 9 mm inside the border, on an irrational
      // lattice that never meets the 0.75 mm subdivided grid or its samples.
      const points: number[] = [];
      const feet: [number, number][] = [];
      const steps: number = 9;
      for (let i: number = 0; i < steps; ++i)
        for (let j: number = 0; j < steps; ++j) {
          const a: number = 0.009 + (i + Math.SQRT1_2) * 0.012 / steps;
          const b: number = 0.009 + (j + Math.SQRT2 - 1) * 0.012 / steps;
          points.push(...place(a, b, height));
          feet.push([a, b]);
        }
      const count: number = feet.length;
      const binding: IHumanFaceUnitsBinding = bindHumanFaceUnits(
        units,
        subdivision,
        points,
        Int32Array.from({ length: count }, (_, v: number): number => v),
        new Uint8Array(count),
      );
      for (let v: number = 0; v < count; ++v) {
        assert.ok(binding.starts[v + 1]! > binding.starts[v]!, `point ${v} is unbound`);
        let total: number = 0;
        const centre: number[] = [0, 0, 0];
        for (let k: number = binding.starts[v]!; k < binding.starts[v + 1]!; ++k) {
          const w: number = binding.weights[k]!;
          const s: number = binding.sources[k]!;
          total += w;
          for (let c: number = 0; c < 3; ++c)
            centre[c]! += w * subdivision.positions[3 * s + c]!;
        }
        assert.ok(Math.abs(total - 1) <= 1e-10, `point ${v} weighs ${total}`);
        const offset: number[] = [0, 1, 2].map(
          (c: number): number => centre[c]! - ORIGIN[c]!,
        );
        const a: number = offset.reduce((s: number, x: number, c: number): number => s + x * E1[c]!, 0);
        const b: number = offset.reduce((s: number, x: number, c: number): number => s + x * E2[c]!, 0);
        // Ten nanometres covers the float32 rounding of the region; the
        // Shepard stencil misses by thousands of them.
        const error: number = Math.hypot(a - feet[v]![0], b - feet[v]![1]);
        assert.ok(error <= 1e-8, `point ${v} misses its foot by ${error} m`);
      }
    },
  );

  test("emits strictly unique sorted sources when negative MLS shares extrapolate past a border", (): void => {
    const n: number = 6;
    const spacing: number = 0.003;
    const units: IHumanFaceUnits = plane(n, spacing);
    const subdivision: IHumanFaceUnitsSubdivision = subdivideHumanFaceUnits(
      units,
      Float64Array.from(units.positions),
      1,
    );
    // Points outside the planar patch border where degree-1 MLS extrapolation
    // produces opposing positive and negative sample shares.
    const feet: readonly [number, number][] = [
      [-0.002, 0.009],
      [-0.001, -0.001],
      [n * spacing + 0.002, 0.009],
      [0.009, n * spacing + 0.002],
      [0.009, -0.002],
    ];
    const points: number[] = feet.flatMap(
      ([a, b]: readonly [number, number]): number[] => place(a, b, 0.001),
    );
    const binding: IHumanFaceUnitsBinding = bindHumanFaceUnits(
      units,
      subdivision,
      points,
      Int32Array.from({ length: feet.length }, (_, v: number): number => v),
      new Uint8Array(feet.length),
    );
    let sawNegativeWeight: boolean = false;
    for (let v: number = 0; v < feet.length; ++v) {
      const start: number = binding.starts[v]!;
      const end: number = binding.starts[v + 1]!;
      assert.ok(end > start, `border point ${v} is unbound`);
      let total: number = 0;
      const centre: number[] = [0, 0, 0];
      let prevSource: number = -1;
      for (let k: number = start; k < end; ++k) {
        const s: number = binding.sources[k]!;
        const w: number = binding.weights[k]!;
        assert.ok(
          s > prevSource,
          `point ${v} emitted duplicate or unsorted source ${s} after ${prevSource}`,
        );
        prevSource = s;
        if (w < 0) sawNegativeWeight = true;
        total += w;
        for (let c: number = 0; c < 3; ++c)
          centre[c]! += w * subdivision.positions[3 * s + c]!;
      }
      assert.ok(Math.abs(total - 1) <= 1e-10, `point ${v} weighs ${total}`);
      const offset: number[] = [0, 1, 2].map(
        (c: number): number => centre[c]! - ORIGIN[c]!,
      );
      const a: number = offset.reduce(
        (acc: number, x: number, c: number): number => acc + x * E1[c]!,
        0,
      );
      const b: number = offset.reduce(
        (acc: number, x: number, c: number): number => acc + x * E2[c]!,
        0,
      );
      const error: number = Math.hypot(a - feet[v]![0], b - feet[v]![1]);
      assert.ok(error <= 1e-7, `border point ${v} misses its foot by ${error} m`);
    }
    assert.equal(sawNegativeWeight, true);
  });
});
