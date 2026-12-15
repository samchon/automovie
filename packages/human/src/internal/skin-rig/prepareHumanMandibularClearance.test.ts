import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { prepareHumanMandibularClearance } from "./prepareHumanMandibularClearance";

describe("prepareHumanMandibularClearance", (): void => {
  test("closure-prepare guard: skips mouth/indices/bound reads after prepare, bypasses early without poisoning cache, caches per-vertex wall gap once, isolates caller mutations, and obeys collinear damping invariants", (): void => {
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

    // First active call on v4 (gap = 0.006 < 2 * 0.008): reads x and z once (2 reads),
    // strictly damps displacement toward zero without reversing direction.
    soft[3 * 4] = -0.008;
    soft[3 * 4 + 1] = 0;
    soft[3 * 4 + 2] = 0;
    clamp(4, [0.006, line - 0.010, 0], [0.006, line - 0.010, 0], soft);
    const damped4a: number = soft[3 * 4]!;
    assert.ok(damped4a > -0.008 && damped4a < 0);
    assert.equal(soft[3 * 4 + 1], 0);
    assert.equal(soft[3 * 4 + 2], 0);
    assert.equal(xzReads, xzAfterPrepare + 2);

    // First active call on v5 (gap = 0.010 < 2 * ||d||): reads x and z once and
    // scales all 3 components collinearly by the same damping factor in (0, 1).
    const d5Init: readonly [number, number, number] = [-0.012, 0.002, -0.001];
    soft[3 * 5] = d5Init[0];
    soft[3 * 5 + 1] = d5Init[1];
    soft[3 * 5 + 2] = d5Init[2];
    clamp(5, [0.010, line - 0.018, 0.005], [0.010, line - 0.018, 0.005], soft);
    const scale5a: number = soft[3 * 5]! / d5Init[0];
    assert.ok(scale5a > 0 && scale5a < 1);
    assert.ok(Math.abs(soft[3 * 5 + 1]! - scale5a * d5Init[1]) <= 1e-12);
    assert.ok(Math.abs(soft[3 * 5 + 2]! - scale5a * d5Init[2]) <= 1e-12);
    assert.equal(xzReads, xzAfterPrepare + 4);

    // Interleaved repeated calls on v4 and v5 must incur 0 additional x/z reads:
    // - gap >= 2 * travel leaves displacement strictly unchanged
    // - larger travel past gap / 2 applies strictly stronger damping (smaller scale factor)
    // - re-evaluating v4 at -0.008 reproduces the cached result identically.
    soft[3 * 5] = -0.004;
    soft[3 * 5 + 1] = 0;
    soft[3 * 5 + 2] = 0;
    clamp(5, [0.010, line - 0.018, 0.005], [0.010, line - 0.018, 0.005], soft);
    assert.equal(soft[3 * 5], -0.004);

    soft[3 * 4] = -0.002;
    soft[3 * 4 + 1] = 0;
    soft[3 * 4 + 2] = 0;
    clamp(4, [0.006, line - 0.010, 0], [0.006, line - 0.010, 0], soft);
    assert.equal(soft[3 * 4], -0.002);

    soft[3 * 4] = -0.012;
    soft[3 * 4 + 1] = 0;
    soft[3 * 4 + 2] = 0;
    clamp(4, [0.006, line - 0.010, 0], [0.006, line - 0.010, 0], soft);
    const scale4Large: number = soft[3 * 4]! / -0.012;
    const scale4Base: number = damped4a / -0.008;
    assert.ok(scale4Large > 0 && scale4Large < scale4Base);

    soft[3 * 4] = -0.008;
    soft[3 * 4 + 1] = 0;
    soft[3 * 4 + 2] = 0;
    clamp(4, [0.006, line - 0.010, 0], [0.006, line - 0.010, 0], soft);
    assert.equal(soft[3 * 4], damped4a);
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
    // damp strictly inside (-0.040, 0), and cache depthReady[7] so the next call
    // incurs 0 x/z reads and applies strictly stronger damping at travel = 0.060.
    soft[3 * 7] = -0.040;
    clamp(7, [0.050, line - 0.012, 0], [0.050, line - 0.012, 0], soft);
    const scale7a: number = soft[3 * 7]! / -0.040;
    assert.ok(scale7a > 0 && scale7a < 1);
    assert.equal(xzReads, xzAfterPrepare + 8);

    soft[3 * 7] = -0.060;
    clamp(7, [0.050, line - 0.012, 0], [0.050, line - 0.012, 0], soft);
    const scale7b: number = soft[3 * 7]! / -0.060;
    assert.ok(scale7b > 0 && scale7b < scale7a);
    assert.equal(xzReads, xzAfterPrepare + 8);

    // Zero re-reads of prepare-time anatomy, indices or bound across all calls.
    assert.equal(mouthReads, mouthAfterPrepare);
    assert.equal(indexReads, indicesAfterPrepare);
    assert.equal(boundReads, boundAfterPrepare);
  });
});
