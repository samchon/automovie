import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { prepareHumanMandibularClearance } from "./prepareHumanMandibularClearance";
import { smoothstep5 } from "./smoothstep5";

describe("prepareHumanMandibularClearance", (): void => {
  test("closure-prepare guard: skips mouth/indices/bound reads after prepare, bypasses early without poisoning cache, caches per-vertex wall gap once, isolates caller mutations, and matches exact analytic relief", (): void => {
    const baseMouth: IAutoMovieHumanOralAnatomy =
      createHumanSkinTubeFace().mouth;
    let mouthReads: number = 0;
    const trackedMouth: IAutoMovieHumanOralAnatomy = new Proxy(baseMouth, {
      get(
        target: IAutoMovieHumanOralAnatomy,
        prop: string | symbol,
      ): unknown {
        if (prop === "stomion" || prop === "lower") ++mouthReads;
        return Reflect.get(target, prop);
      },
    });

    const line: number = baseMouth.stomion / 1000;
    const height: number = baseMouth.lower / 1000;

    // Flat vertical rigid wall at x = 0, y in [line - 0.030, line - 0.004], z in [-0.020, 0.020]
    // (vertices 0..3), plus four test vertices:
    // - v4: free vertex at x = 0.006 (exact analytic wall gap = 0.006)
    // - v5: free vertex at x = 0.010, lower y and z = 0.005 (exact gap = 0.010)
    // - v6: above stomion (y >= line) bypass control
    // - v7: initially outside AABB for small travel, inside AABB for larger travel (exact gap = 0.050)
    const rawPositions: number[] = [
      0, line - 0.030, -0.020,
      0, line - 0.030, 0.020,
      0, line - 0.004, 0.020,
      0, line - 0.004, -0.020,
      0.006, line - 0.010, 0,
      0.010, line - 0.018, 0.005,
      0.004, line + 0.005, 0,
      0.050, line - 0.012, 0,
    ];
    const rawIndices: number[] = [0, 1, 2, 0, 2, 3];
    const rawBound: Uint8Array = new Uint8Array([1, 1, 1, 1, 0, 0, 0, 0]);
    const jawWeights: Float64Array = new Float64Array([1, 1, 1, 1, 0, 0, 0, 0]);

    let indexReads: number = 0;
    const trackedIndices: ArrayLike<number> = new Proxy(rawIndices, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++indexReads;
        return Reflect.get(target, prop);
      },
    });
    let boundReads: number = 0;
    const trackedBound: Uint8Array = new Proxy(rawBound, {
      get(target: Uint8Array, prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++boundReads;
        const value: unknown = Reflect.get(target, prop, target);
        return typeof value === "function"
          ? (value as (...args: unknown[]) => unknown).bind(target)
          : value;
      },
    });
    let xzReads: number = 0;
    const trackedPositions: ArrayLike<number> = new Proxy(rawPositions, {
      get(target: number[], prop: string | symbol): unknown {
        if (typeof prop === "string" && /^\d+$/.test(prop)) {
          const idx: number = Number(prop);
          if (idx % 3 !== 1) ++xzReads;
        }
        return Reflect.get(target, prop);
      },
    });

    const clamp: ReturnType<typeof prepareHumanMandibularClearance> =
      prepareHumanMandibularClearance(
        trackedMouth,
        trackedPositions,
        trackedIndices,
        trackedBound,
        jawWeights,
      );
    assert.ok(clamp !== null);
    const mouthAfterPrepare: number = mouthReads;
    const indicesAfterPrepare: number = indexReads;
    const boundAfterPrepare: number = boundReads;
    const xzAfterPrepare: number = xzReads;
    assert.ok(mouthAfterPrepare >= 2);
    assert.ok(indicesAfterPrepare > 0);
    assert.ok(boundAfterPrepare > 0);

    // Snapshot isolation: mutating caller indices and bound after preparation
    // must not affect wall queries on uncached vertices.
    rawIndices.fill(0);
    rawBound.fill(0);

    const expectedAfterRelief: (
      y: number,
      gap: number,
      dx: number,
      dy: number,
      dz: number,
    ) => readonly [number, number, number] = (
      y: number,
      gap: number,
      dx: number,
      dy: number,
      dz: number,
    ): readonly [number, number, number] => {
      const travel: number = Math.hypot(dx, dy, dz);
      if (travel === 0 || gap >= 2 * travel) return [dx, dy, dz];
      const support: number = smoothstep5((line - y) / height);
      const relief: number =
        support *
        smoothstep5(2 - gap / travel) *
        (1 - gap / Math.hypot(gap, travel));
      return [dx - relief * dx, dy - relief * dy, dz - relief * dz];
    };

    const soft: Float64Array = new Float64Array(rawPositions.length);

    // Bypass 1: above stomion (v6) must skip x/z reads and leave soft untouched.
    soft[3 * 6] = -0.010;
    clamp(6, [0.004, line + 0.005, 0], [0.004, line + 0.005, 0], soft);
    assert.equal(soft[3 * 6], -0.010);
    assert.equal(xzReads, xzAfterPrepare);

    // Bypass 2: zero travel on v4 must skip x/z reads.
    soft[3 * 4] = 0;
    clamp(4, [0.006, line - 0.010, 0], [0.006, line - 0.010, 0], soft);
    assert.equal(xzReads, xzAfterPrepare);

    // First active call on v4: reads x and z once (2 reads), caches gap = 0.006.
    soft[3 * 4] = -0.008;
    soft[3 * 4 + 1] = 0;
    soft[3 * 4 + 2] = 0;
    clamp(4, [0.006, line - 0.010, 0], [0.006, line - 0.010, 0], soft);
    const exp4a: readonly [number, number, number] = expectedAfterRelief(
      line - 0.010,
      0.006,
      -0.008,
      0,
      0,
    );
    assert.ok(Math.abs(soft[3 * 4]! - exp4a[0]) <= 1e-12);
    assert.ok(soft[3 * 4]! > -0.008 && soft[3 * 4]! < 0);
    assert.equal(xzReads, xzAfterPrepare + 2);

    // First active call on v5 (distinct gap = 0.010, distinct height): reads x and z once.
    soft[3 * 5] = -0.012;
    soft[3 * 5 + 1] = 0.002;
    soft[3 * 5 + 2] = -0.001;
    clamp(5, [0.010, line - 0.018, 0.005], [0.010, line - 0.018, 0.005], soft);
    const exp5a: readonly [number, number, number] = expectedAfterRelief(
      line - 0.018,
      0.010,
      -0.012,
      0.002,
      -0.001,
    );
    assert.ok(Math.abs(soft[3 * 5]! - exp5a[0]) <= 1e-12);
    assert.ok(Math.abs(soft[3 * 5 + 1]! - exp5a[1]) <= 1e-12);
    assert.ok(Math.abs(soft[3 * 5 + 2]! - exp5a[2]) <= 1e-12);
    assert.equal(xzReads, xzAfterPrepare + 4);

    // Interleaved repeated calls on v4 and v5 (including gap >= 2*travel no-op and active relief)
    // must incur 0 additional x/z reads and match analytic expectations exactly.
    const repeats: readonly {
      v: number;
      y: number;
      gap: number;
      d: readonly [number, number, number];
    }[] = [
      { v: 5, y: line - 0.018, gap: 0.010, d: [-0.004, 0, 0] },
      { v: 4, y: line - 0.010, gap: 0.006, d: [-0.011, -0.001, 0.001] },
      { v: 5, y: line - 0.018, gap: 0.010, d: [-0.015, 0, 0.002] },
      { v: 4, y: line - 0.010, gap: 0.006, d: [-0.002, 0, 0] },
    ];
    for (const r of repeats) {
      const off: number = 3 * r.v;
      soft[off] = r.d[0];
      soft[off + 1] = r.d[1];
      soft[off + 2] = r.d[2];
      const pt: readonly number[] = [
        rawPositions[off]!,
        rawPositions[off + 1]!,
        rawPositions[off + 2]!,
      ];
      clamp(r.v, pt, pt, soft);
      const exp: readonly [number, number, number] = expectedAfterRelief(
        r.y,
        r.gap,
        r.d[0],
        r.d[1],
        r.d[2],
      );
      assert.ok(Math.abs(soft[off]! - exp[0]) <= 1e-12);
      assert.ok(Math.abs(soft[off + 1]! - exp[1]) <= 1e-12);
      assert.ok(Math.abs(soft[off + 2]! - exp[2]) <= 1e-12);
    }
    assert.equal(xzReads, xzAfterPrepare + 4);

    // Bypass 3 (AABB reject without poisoning depthReady): v7 at x = 0.050 with travel = 0.010
    // has reach = 0.020 < 0.050 so AABB skips surface query and does not cache.
    soft[3 * 7] = -0.010;
    soft[3 * 7 + 1] = 0;
    soft[3 * 7 + 2] = 0;
    clamp(7, [0.050, line - 0.012, 0], [0.050, line - 0.012, 0], soft);
    assert.equal(soft[3 * 7], -0.010);
    assert.equal(xzReads, xzAfterPrepare + 6);

    // Later call on v7 with travel = 0.040 (reach = 0.080 > 0.050) must still query
    // the snapshotted wall cleanly (even after rawIndices/rawBound were zeroed),
    // apply exact relief for gap = 0.050, and cache depthReady[7] so the next call
    // incurs 0 x/z reads.
    soft[3 * 7] = -0.040;
    clamp(7, [0.050, line - 0.012, 0], [0.050, line - 0.012, 0], soft);
    const exp7a: readonly [number, number, number] = expectedAfterRelief(
      line - 0.012,
      0.050,
      -0.040,
      0,
      0,
    );
    assert.ok(Math.abs(soft[3 * 7]! - exp7a[0]) <= 1e-12);
    assert.ok(soft[3 * 7]! > -0.040 && soft[3 * 7]! < 0);
    assert.equal(xzReads, xzAfterPrepare + 8);

    soft[3 * 7] = -0.060;
    clamp(7, [0.050, line - 0.012, 0], [0.050, line - 0.012, 0], soft);
    const exp7b: readonly [number, number, number] = expectedAfterRelief(
      line - 0.012,
      0.050,
      -0.060,
      0,
      0,
    );
    assert.ok(Math.abs(soft[3 * 7]! - exp7b[0]) <= 1e-12);
    assert.equal(xzReads, xzAfterPrepare + 8);

    // Zero re-reads of prepare-time anatomy, indices or bound across all calls.
    assert.equal(mouthReads, mouthAfterPrepare);
    assert.equal(indexReads, indicesAfterPrepare);
    assert.equal(boundReads, boundAfterPrepare);
  });
});
