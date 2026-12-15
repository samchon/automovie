import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import { eigenSymmetric3x3 } from "./eigenSymmetric3x3";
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

  test("one surface index matches brute-force 33-NN MLS across fissure classes, ties and static regions", (): void => {
    const n: number = 6;
    const spacing: number = 0.003;
    const units: IHumanFaceUnits = plane(n, spacing);
    // Split the patch into upper/lower mouth and upper/lower lid regions,
    // leaving the last column of vertices unmoved by any target.
    const stride: number = n + 1;
    const movingIndices: number[] = [];
    for (let i: number = 0; i <= n; ++i) {
      for (let j: number = 0; j <= n; ++j) {
        const v: number = i * stride + j;
        if (i >= 3) units.jaw[v] = 1;
        if (j <= 2) units.upperLid[v] = 1;
        else if (j >= 4) units.lowerLid[v] = 1;
        if (j < n) movingIndices.push(v);
      }
    }
    units.targets = [
      {
        name: "partial",
        pack: "faceunits01",
        indices: Uint16Array.from(movingIndices),
        deltas: new Float32Array(3 * movingIndices.length).fill(0.001),
      },
    ];
    const subdivision: IHumanFaceUnitsSubdivision = subdivideHumanFaceUnits(
      units,
      Float64Array.from(units.positions),
      1,
    );

    // Independently construct all 1 mm quad samples matching the spec.
    const samplePos: number[][] = [];
    const sampleCorners: number[][] = [];
    const sampleShares: number[][] = [];
    const sampleMask: number[] = [];
    const sampleMoves: boolean[] = [];
    const movingBase: Uint8Array = new Uint8Array(units.vertexCount);
    for (const idx of movingIndices) movingBase[idx] = 1;
    const movingSub: Uint8Array = new Uint8Array(subdivision.vertexCount);
    for (let v: number = 0; v < subdivision.vertexCount; ++v) {
      for (
        let k: number = subdivision.stencilStarts[v]!;
        k < subdivision.stencilStarts[v + 1]!;
        ++k
      ) {
        if (movingBase[subdivision.stencilSources[k]!] === 1) {
          movingSub[v] = 1;
          break;
        }
      }
    }
    const quadCount: number = subdivision.quads.length / 4;
    for (let q: number = 0; q < quadCount; ++q) {
      const c: number[] = [
        subdivision.quads[4 * q]!,
        subdivision.quads[4 * q + 1]!,
        subdivision.quads[4 * q + 2]!,
        subdivision.quads[4 * q + 3]!,
      ];
      const p: number[][] = c.map((u: number): number[] => [
        subdivision.positions[3 * u]!,
        subdivision.positions[3 * u + 1]!,
        subdivision.positions[3 * u + 2]!,
      ]);
      const maxEdge: number = Math.max(
        Math.hypot(p[0]![0]! - p[1]![0]!, p[0]![1]! - p[1]![1]!, p[0]![2]! - p[1]![2]!),
        Math.hypot(p[1]![0]! - p[2]![0]!, p[1]![1]! - p[2]![1]!, p[1]![2]! - p[2]![2]!),
        Math.hypot(p[2]![0]! - p[3]![0]!, p[2]![1]! - p[3]![1]!, p[2]![2]! - p[3]![2]!),
        Math.hypot(p[3]![0]! - p[0]![0]!, p[3]![1]! - p[0]![1]!, p[3]![2]! - p[0]![2]!),
      );
      const nDiv: number = Math.max(1, Math.ceil(maxEdge / 0.001));
      const parentPoly: number = subdivision.parents[q]!;
      let mask: number = 0;
      for (
        let k: number = units.polygonStarts[parentPoly]!;
        k < units.polygonStarts[parentPoly + 1]!;
        ++k
      ) {
        const u: number = units.polygons[k]!;
        mask |= units.jaw[u]! >= 0.5 ? 2 : 1;
        if (units.upperLid[u]! > units.lowerLid[u]!) mask |= 4;
        if (units.lowerLid[u]! > units.upperLid[u]!) mask |= 8;
      }
      for (let i: number = 0; i <= nDiv; ++i) {
        const u: number = i / nDiv;
        for (let j: number = 0; j <= nDiv; ++j) {
          const v: number = j / nDiv;
          const w: number[] = [
            (1 - u) * (1 - v),
            u * (1 - v),
            u * v,
            (1 - u) * v,
          ];
          const pos: number[] = [0, 0, 0];
          let moves: boolean = false;
          for (let k: number = 0; k < 4; ++k) {
            if (w[k] === 0) continue;
            pos[0] = pos[0]! + w[k]! * p[k]![0]!;
            pos[1] = pos[1]! + w[k]! * p[k]![1]!;
            pos[2] = pos[2]! + w[k]! * p[k]![2]!;
            if (movingSub[c[k]!] === 1) moves = true;
          }
          samplePos.push(pos);
          sampleCorners.push(c);
          sampleShares.push(w);
          sampleMask.push(mask);
          sampleMoves.push(moves);
        }
      }
    }

    // Query points spanning all fissure classes, exact on-sample tie, distant
    // off-surface point, and far-right static border.
    const onSample: readonly number[] = samplePos[25]!;
    const queries: readonly { pt: readonly number[]; cls: number }[] = [
      { pt: place(0.0045, 0.0045, 0.0012), cls: 0 },
      { pt: place(0.0075, 0.006, 0.0018), cls: 1 },
      { pt: place(0.0115, 0.006, 0.0018), cls: 3 },
      { pt: place(0.009, 0.004, 0.0025), cls: 4 },
      { pt: place(0.009, 0.013, 0.0025), cls: 8 },
      { pt: place(0.006, 0.003, 0.0015), cls: 1 | 4 },
      { pt: place(0.014, 0.014, 0.0015), cls: 3 | 8 },
      { pt: onSample, cls: 0 },
      { pt: place(-0.004, 0.008, 0.012), cls: 0 },
    ];
    const points: number[] = queries.flatMap(
      (q: { pt: readonly number[]; cls: number }): number[] => [...q.pt],
    );
    const classes: Uint8Array = Uint8Array.from(
      queries.map((q: { pt: readonly number[]; cls: number }): number => q.cls),
    );
    let indexed: number = 0;
    const binding: IHumanFaceUnitsBinding = bindHumanFaceUnits(
      units,
      subdivision,
      points,
      Int32Array.from({ length: queries.length }, (_, i: number): number => i),
      classes,
      (event: IHumanSkinSubStageProfile): void => {
        if (event.subStage === "bindQuery")
          indexed += event.counts?.indexedSamples ?? 0;
      },
    );
    assert.equal(indexed, samplePos.length);

    const admitted = (c: number, a: number): boolean => {
      if ((c & 1) !== 0 && (a & ((c & 2) !== 0 ? 2 : 1)) === 0) return false;
      if ((c & 4) !== 0 && (a & 12) === 8) return false;
      if ((c & 8) !== 0 && (a & 12) === 4) return false;
      return true;
    };

    for (let qi: number = 0; qi < queries.length; ++qi) {
      const { pt, cls }: { pt: readonly number[]; cls: number } = queries[qi]!;
      const ranked: { s: number; dSq: number }[] = [];
      for (let s: number = 0; s < samplePos.length; ++s) {
        if (!admitted(cls, sampleMask[s]!)) continue;
        const sp: number[] = samplePos[s]!;
        const dx: number = sp[0]! - pt[0]!;
        const dy: number = sp[1]! - pt[1]!;
        const dz: number = sp[2]! - pt[2]!;
        ranked.push({ s, dSq: dx * dx + dy * dy + dz * dz });
      }
      ranked.sort(
        (a: { s: number; dSq: number }, b: { s: number; dSq: number }): number =>
          a.dSq !== b.dSq ? a.dSq - b.dSq : a.s - b.s,
      );
      const expected: Map<number, number> = new Map();
      const addExpected = (s: number, w: number): void => {
        if (w === 0) return;
        const c: number[] = sampleCorners[s]!;
        const sh: number[] = sampleShares[s]!;
        for (let k: number = 0; k < 4; ++k) {
          if (sh[k] === 0) continue;
          expected.set(c[k]!, (expected.get(c[k]!) ?? 0) + w * sh[k]!);
        }
      };
      if (
        ranked.length > 32 &&
        ranked.slice(0, 32).some((r: { s: number; dSq: number }): boolean => sampleMoves[r.s]!)
      ) {
        if (ranked[0]!.dSq <= 1e-18) {
          let on: number = 0;
          while (on < 32 && ranked[on]!.dSq <= 1e-18) ++on;
          for (let q: number = 0; q < on; ++q) addExpected(ranked[q]!.s, 1 / on);
        } else {
          const radius: number = Math.sqrt(ranked[32]!.dSq);
          const renka: number[] = [];
          let total: number = 0;
          for (let q: number = 0; q < 32; ++q) {
            const d: number = Math.sqrt(ranked[q]!.dSq);
            const x: number = Math.max(0, radius - d) / (radius * d);
            const xx: number = x * x;
            renka.push(xx);
            total += xx;
          }
          const cPos: number[] = [0, 0, 0];
          for (let q: number = 0; q < 32; ++q) {
            const sp: number[] = samplePos[ranked[q]!.s]!;
            for (let a: number = 0; a < 3; ++a)
              cPos[a] = cPos[a]! + (renka[q]! * sp[a]!) / total;
          }
          let c00: number = 0;
          let c01: number = 0;
          let c02: number = 0;
          let c11: number = 0;
          let c12: number = 0;
          let c22: number = 0;
          const share: number[] = renka.map((w: number): number => w / total);
          for (let q: number = 0; q < 32; ++q) {
            const w: number = renka[q]!;
            const sp: number[] = samplePos[ranked[q]!.s]!;
            const dx: number = sp[0]! - cPos[0]!;
            const dy: number = sp[1]! - cPos[1]!;
            const dz: number = sp[2]! - cPos[2]!;
            c00 += w * dx * dx;
            c01 += w * dx * dy;
            c02 += w * dx * dz;
            c11 += w * dy * dy;
            c12 += w * dy * dz;
            c22 += w * dz * dz;
          }
          const vals: Float64Array = new Float64Array(3);
          const vecs: Float64Array = new Float64Array(9);
          eigenSymmetric3x3(c00, c01, c02, c11, c12, c22, vals, vecs, true);
          let spread: number = 0;
          for (let q: number = 0; q < 32; ++q) spread += ranked[q]!.dSq;
          spread = Math.sqrt(spread / 32);
          for (let k: number = 0; k < 2; ++k) {
            const variance: number = vals[k]!;
            if ((Math.sqrt(variance) * radius) / spread < 0.01) continue;
            const ax: number = vecs[3 * k]!;
            const ay: number = vecs[3 * k + 1]!;
            const az: number = vecs[3 * k + 2]!;
            const moment: number =
              ax * (cPos[0]! - pt[0]!) +
              ay * (cPos[1]! - pt[1]!) +
              az * (cPos[2]! - pt[2]!);
            for (let q: number = 0; q < 32; ++q) {
              const sp: number[] = samplePos[ranked[q]!.s]!;
              const along: number =
                ax * (sp[0]! - cPos[0]!) +
                ay * (sp[1]! - cPos[1]!) +
                az * (sp[2]! - cPos[2]!);
              share[q] = share[q]! - (renka[q]! * (moment / variance)) * along;
            }
          }
          for (let q: number = 0; q < 32; ++q) addExpected(ranked[q]!.s, share[q]!);
        }
      }

      const expSources: number[] = [...expected.keys()].sort(
        (a: number, b: number): number => a - b,
      );
      const start: number = binding.starts[qi]!;
      const end: number = binding.starts[qi + 1]!;
      const actualSources: number[] = Array.from(binding.sources.subarray(start, end));
      assert.deepEqual(actualSources, expSources, `query ${qi} (class ${cls}) sources mismatch`);
      for (let k: number = 0; k < expSources.length; ++k) {
        const diff: number = Math.abs(
          binding.weights[start + k]! - expected.get(expSources[k]!)!,
        );
        assert.ok(
          diff <= 1e-12,
          `query ${qi} (class ${cls}) source ${expSources[k]!} diff ${diff}`,
        );
      }
    }
  });

  test("work-count guard: BVH-accelerated pool gather prunes sample tests sublinearly as grid scales, reuses cell pools, and skips eigensolves on static regions", (): void => {
    function buildGrid(
      n: number,
      hasMovers: boolean,
    ): {
      units: IHumanFaceUnits;
      subdivision: IHumanFaceUnitsSubdivision;
      sampleCount: number;
    } {
      const h: number = 0.004;
      const count: number = (n + 1) * (n + 1);
      const positions: number[] = [];
      for (let i: number = 0; i <= n; ++i)
        for (let j: number = 0; j <= n; ++j)
          positions.push(i * h, j * h, 0);
      const polygons: number[] = [];
      const polygonStarts: number[] = [0];
      for (let i: number = 0; i < n; ++i)
        for (let j: number = 0; j < n; ++j) {
          const at: (a: number, b: number) => number = (a: number, b: number): number =>
            a * (n + 1) + b;
          polygons.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
          polygonStarts.push(polygons.length);
        }
      const movedIndices: number[] = [];
      const movedDeltas: number[] = [];
      if (hasMovers) {
        for (let v: number = 0; v < count; ++v) {
          movedIndices.push(v);
          movedDeltas.push(0.001, 0, 0);
        }
      }
      const units: IHumanFaceUnits = {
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
        targets: hasMovers
          ? [
              {
                name: "shift",
                pack: "faceunits01",
                indices: Uint16Array.from(movedIndices),
                deltas: Float32Array.from(movedDeltas),
              },
            ]
          : [],
      };
      const subdivision: IHumanFaceUnitsSubdivision = subdivideHumanFaceUnits(
        units,
        Float64Array.from(units.positions),
        0,
      );
      return { units, subdivision, sampleCount: n * n * 25 };
    }

    // Eight query vertices clustered near the lower-left patch of the grid.
    const queryPoints: number[] = [];
    for (let i: number = 0; i < 8; ++i)
      queryPoints.push(0.006 + i * 0.002, 0.008 + (i % 3) * 0.002, 0.0005);
    const coincident: Int32Array = Int32Array.from(
      { length: 8 },
      (_: unknown, i: number): number => i,
    );
    const classes: Uint8Array = new Uint8Array(8);

    function measureCounts(
      gridData: ReturnType<typeof buildGrid>,
    ): Record<string, number> {
      let queryCounts: Record<string, number> | undefined;
      bindHumanFaceUnits(
        gridData.units,
        gridData.subdivision,
        queryPoints,
        coincident,
        classes,
        (entry: IHumanSkinSubStageProfile): void => {
          if (entry.subStage === "bindQuery" && entry.counts !== undefined)
            queryCounts = entry.counts;
        },
      );
      assert.ok(queryCounts !== undefined);
      return queryCounts;
    }

    const smallGrid: ReturnType<typeof buildGrid> = buildGrid(8, true);
    const largeGrid: ReturnType<typeof buildGrid> = buildGrid(16, true);
    const smallCounts: Record<string, number> = measureCounts(smallGrid);
    const largeCounts: Record<string, number> = measureCounts(largeGrid);

    assert.equal(smallCounts.poolBuilds, 0);
    assert.equal(largeCounts.poolBuilds, 0);
    assert.equal(smallCounts.eigenSolves, 8);
    assert.equal(largeCounts.eigenSolves, 8);
    // Live 33-NN heap updates must stay bounded well below linear grid size
    // and scale sublinearly across 4x unrelated grid growth (catches full-pool
    // sort or full-scan regressions on both grid sizes).
    assert.ok(
      smallCounts.heapUpdates! >= 8 * 33 &&
        smallCounts.heapUpdates! < smallGrid.sampleCount,
      `expected bounded small heap updates: updates=${smallCounts.heapUpdates}, total=${smallGrid.sampleCount}`,
    );
    assert.ok(
      largeCounts.heapUpdates! <= Math.ceil(smallCounts.heapUpdates! * 1.6) &&
        largeCounts.heapUpdates! < 0.25 * largeGrid.sampleCount,
      `expected sublinear heap updates across 4x grid growth: small=${smallCounts.heapUpdates}, large=${largeCounts.heapUpdates}, total=${largeGrid.sampleCount}`,
    );
    // Growing unrelated grid area 4x must keep visited leaves and sample tests bounded well below linear scaling.
    assert.ok(
      largeCounts.gatherCellsVisited! <=
        Math.ceil(smallCounts.gatherCellsVisited! * 1.6),
      `expected sublinear BVH leaf visits across 4x grid growth: small=${smallCounts.gatherCellsVisited}, large=${largeCounts.gatherCellsVisited}`,
    );
    assert.ok(
      largeCounts.gatherSamplesTested! <=
        Math.ceil(smallCounts.gatherSamplesTested! * 1.6),
      `expected sublinear BVH pruning across 4x grid growth: small=${smallCounts.gatherSamplesTested}, large=${largeCounts.gatherSamplesTested}`,
    );
    assert.ok(
      largeCounts.gatherSamplesTested! < 0.35 * 8 * largeGrid.sampleCount,
      `expected BVH to prune distant samples: tested=${largeCounts.gatherSamplesTested} of ${8 * largeGrid.sampleCount}`,
    );

    // Static region (zero moving target vertices) must skip all BVH queries, heap updates and 3x3 eigendecompositions.
    const staticGrid: ReturnType<typeof buildGrid> = buildGrid(8, false);
    const staticCounts: Record<string, number> = measureCounts(staticGrid);
    assert.equal(staticCounts.gatherSamplesTested, 0);
    assert.equal(staticCounts.indexedSamples, 0);
    assert.equal(staticCounts.heapUpdates, 0);
    assert.equal(staticCounts.eigenSolves, 0);
    assert.equal(staticCounts.outputEntries, 0);

    // A corner moves, but its support cannot reach the opposite cell. Once
    // that cell is proved static, a second point in it needs no nearest search.
    const mixed: ReturnType<typeof buildGrid> = buildGrid(8, false);
    const units: IHumanFaceUnits = {
      ...mixed.units,
      targets: [{
        name: "corner",
        pack: "faceunits01",
        indices: Uint16Array.of(mixed.units.vertexCount - 1),
        deltas: Float32Array.of(0.001, 0, 0),
      }],
    };
    const points: number[] = [0.001, 0.001, 0, 0.004, 0.004, 0, 0.032, 0.032, 0];
    function samples(vertices: Int32Array): number {
      let tested: number | undefined;
      const binding: IHumanFaceUnitsBinding = bindHumanFaceUnits(
        units,
        mixed.subdivision,
        points,
        vertices,
        new Uint8Array(vertices.length),
        (entry: IHumanSkinSubStageProfile): void => {
          if (entry.subStage === "bindQuery") tested = entry.counts?.gatherSamplesTested;
        },
      );
      assert.ok(tested !== undefined && tested > 0);
      assert.equal(binding.starts[vertices.length - 1], 0);
      assert.ok(binding.starts[vertices.length]! > 0);
      return tested;
    }
    assert.equal(samples(Int32Array.of(0, 1, 2)), samples(Int32Array.of(0, 2)));

    // Cells (8, -8185, 0) and (7, 7, 0) collide if an out-of-range
    // coordinate is allowed to borrow a bit from the preceding axis.
    // The first sees a static edge. It must never suppress the moving corner.
    points.push(8.5 * 0.0045, -8184.5 * 0.0045, 0);
    samples(Int32Array.of(3, 2));
  });
});
