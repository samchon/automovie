import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { acceptStaged } from "../test/acceptStaged";
import { drawRig } from "../test/drawRig";
import { divideByComfort } from "./divideByComfort";
import { divideValue } from "./divideValue";

describe("divideByComfort and divideValue", (): void => {
  test("divideByComfort bisects sorted corner slopes instead of scanning all slopes linearly", (): void => {
    const makeParts = (count: number) => {
      let partReads: number = 0;
      const coordinates = Array.from({ length: count }, (_, i) => {
        const raw = [
          { least: -10, most: -2 - i * 0.5, origin: -2 - i * 0.5, value: 0, slope: -1 - i * 0.2, bend: 1 },
          { least: -2 - i * 0.5, most: 2 + i * 0.5, origin: 0, value: 0, slope: 0, bend: 0.5 + i * 0.1 },
          { least: 2 + i * 0.5, most: 10, origin: 2 + i * 0.5, value: 0, slope: 1 + i * 0.2, bend: 2 },
        ];
        const parts = new Proxy(raw, {
          get(target, key) {
            if (typeof key === "string" && /^[0-9]+$/.test(key)) ++partReads;
            return Reflect.get(target, key, target);
          },
        });
        return { parts, rest: 0, least: -10, most: 10 };
      });
      const result = divideByComfort(coordinates, count * 3.5);
      const sum = result.reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(sum - count * 3.5) < 1e-9);
      return partReads;
    };
    const reads16 = makeParts(16);
    const reads32 = makeParts(32);
    // Linear scan over O(N) slopes evaluates N coordinates at O(N) slopes => O(N^2) reads (> 4000 for N=32).
    // Pre-clipped binary search over slopes uses O(N) initial part reads (<= 6 * N) regardless of slope probes!
    assert.ok(reads32 <= 600, `expected <= 600 part reads for 32 coordinates, got ${reads32}`);
    assert.ok(reads32 <= 3 * reads16, `expected near-linear growth: 16 -> ${reads16}, 32 -> ${reads32}`);
  });

  test("divideValue computes analytic rates in one division pass without finite-difference re-division", (): void => {
    const rawRig = drawRig([-1, 0, 1, 2]);
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
      rig: {
        ...rawRig,
        joints: rawRig.joints!.map((joint, idx) => ({
          ...joint,
          motion: joint.motion.type === "axes"
            ? {
                ...joint.motion,
                axes: joint.motion.axes.map((axis) => ({
                  ...axis,
                  range: { least: -30, most: idx === 0 ? 10 : 40 },
                  comfort: { type: "square" as const, below: 1 + idx, above: 2 + idx },
                })),
              }
            : joint.motion,
        })),
      },
    }));
    const use = { coordinates: Int32Array.of(0, 1, 2), shares: null };
    let freedomReads: number = 0;
    const watchedCoords = new Proxy(rig.coordinates, {
      get(target, key) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++freedomReads;
        return Reflect.get(target, key, target);
      },
    });
    const watchedRig = { ...rig, coordinates: watchedCoords };

    for (const [value, rate] of [[15, 6], [25, -4], [95, 3], [-100, -2]] as const) {
      freedomReads = 0;
      const analytic = divideValue(watchedRig, use, value, rate);
      assert.ok(typeof analytic !== "string");
      // One division reads each coordinate once for coordinateFreedom + once for coordinatePart (+ unit).
      // Two divisions (finite difference) read coordinatePart twice.
      assert.ok(freedomReads <= 10, `expected <= 10 coordinate reads in one pass, got ${freedomReads}`);

      // Verify analytic rates match one-sided finite difference from value-only calls.
      const eps = Math.sign(rate) * 1e-6;
      const a = divideValue(rig, use, value, null);
      const b = divideValue(rig, use, value + eps, null);
      assert.ok(typeof a !== "string" && typeof b !== "string");
      assert.deepEqual(analytic.values, a.values);
      analytic.rates!.forEach((r, i) => {
        const expected = ((b.values[i]! - a.values[i]!) / eps) * rate;
        assert.ok(Math.abs(r - expected) < 1e-4, `val=${value} rate=${rate} idx=${i}: ${r} vs ${expected}`);
      });
    }

    // Also verify shared-weights division (non-comfort) at interior, clamped, corner and excess values.
    const sharedUse = { coordinates: Int32Array.of(0, 1, 2), shares: Float64Array.of(0.5, 0.3, 0.2) };
    for (const [value, rate] of [[10, 5], [20, 5], [20, -5], [50, 4], [100, 2]] as const) {
      const analytic = divideValue(rig, sharedUse, value, rate);
      assert.ok(typeof analytic !== "string");
      const eps = Math.sign(rate) * 1e-6;
      const a = divideValue(rig, sharedUse, value, null);
      const b = divideValue(rig, sharedUse, value + eps, null);
      assert.ok(typeof a !== "string" && typeof b !== "string");
      assert.deepEqual(analytic.values, a.values);
      analytic.rates!.forEach((r, i) => {
        const expected = ((b.values[i]! - a.values[i]!) / eps) * rate;
        assert.ok(Math.abs(r - expected) < 1e-4, `shared val=${value} rate=${rate} idx=${i}: ${r} vs ${expected}`);
      });
    }
  });
});
