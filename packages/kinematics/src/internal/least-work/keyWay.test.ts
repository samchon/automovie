import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import type { IBaseKey } from "./IBaseKey";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { easedWay } from "./easedWay";
import { keyWay } from "./keyWay";
import { timedWay } from "./timedWay";

describe("Straight way and eased way work-count reuse", (): void => {
  test("keyWay computes two sines and two cosines once per attitude share and preserves zero turns", (): void => {
    const sinSpy = vi.spyOn(AutoMovieGeometryMath, "sin");
    const cosSpy = vi.spyOn(AutoMovieGeometryMath, "cos");
    try {
      const from: readonly number[] = [0, 0, 0, 1];
      const to: readonly number[] = [0, Math.SQRT1_2, 0, Math.SQRT1_2];
      const way = keyWay("attitude", from, to);
      sinSpy.mockClear();
      cosSpy.mockClear();
      const mid = way.read(0.35);
      assert.equal(sinSpy.mock.calls.length, 2);
      assert.equal(cosSpy.mock.calls.length, 2);
      const norm: number = Math.sqrt(
        mid.value.reduce((sum: number, one: number): number => sum + one * one, 0),
      );
      assert.ok(Math.abs(norm - 1) < 1e-12);
      // Zero turn uses linear fallback with zero trig calls on read.
      const flat = keyWay("attitude", from, from);
      sinSpy.mockClear();
      cosSpy.mockClear();
      assert.equal(flat.size, 0);
      assert.deepEqual(flat.read(0.5), { value: from, slope: [0, 0, 0, 0] });
      assert.equal(sinSpy.mock.calls.length, 0);
      assert.equal(cosSpy.mock.calls.length, 0);
    } finally {
      sinSpy.mockRestore();
      cosSpy.mockRestore();
    }
  });

  test("timedWay reads initial attitude slope once and reuses passSpeeds endpoints unless braking replaces the way", (): void => {
    const sinSpy = vi.spyOn(AutoMovieGeometryMath, "sin");
    const cosSpy = vi.spyOn(AutoMovieGeometryMath, "cos");
    try {
      const q0: readonly number[] = [0, 0, 0, 1];
      const q1: readonly number[] = [
        0,
        Math.sqrt((1 - Math.SQRT1_2) / 2),
        0,
        Math.sqrt((1 + Math.SQRT1_2) / 2),
      ];
      const q2: readonly number[] = [0, Math.SQRT1_2, 0, Math.SQRT1_2];
      const keys: readonly IBaseKey[] = [
        { second: 0, value: q0, rate: null },
        { second: 1, value: q1, rate: null },
        { second: 2, value: q2, rate: null },
      ];
      const track = {
        kind: "attitude" as const,
        limits: { speed: 180, acceleration: 360 },
        tolerance: 1e-3,
        time: 1e-4,
      };
      // Two segments of an attitude fastest pace: passSpeeds prepares both ways (setup + begin + end).
      // timedWay reuses them without redoing the 80/144 entry trig evaluations.
      sinSpy.mockClear();
      cosSpy.mockClear();
      const findings: StagedFinding[] = [];
      const fastest = timedWay(
        track,
        { name: "turn", keys },
        { type: "fastest", acceleration: 360, braking: 360 },
        [0, 0, 0, 0],
        findings,
      );
      assert.ok(fastest !== null && fastest.way !== null);
      assert.equal(findings.length, 0);
      const fastestTrig: number = sinSpy.mock.calls.length + cosSpy.mock.calls.length;
      // Without reuse & hoisting, entry slope alone took 144 trig calls per segment plus setup + fitCurve.
      assert.ok(fastestTrig < 260, `unexpected trig count ${fastestTrig}`);

      // Positive control: incoming rate going backwards triggers braking and rebuilds the first way.
      const backwardFindings: StagedFinding[] = [];
      const braked = timedWay(
        track,
        { name: "brake", keys: keys.slice(0, 2) },
        { type: "fastest", acceleration: 360, braking: 360 },
        [0, -0.5, 0, 0],
        backwardFindings,
      );
      assert.ok(braked !== null && braked.way !== null);
      assert.equal(backwardFindings.length, 0);
      assert.deepEqual(braked.end.value, q1);
    } finally {
      sinSpy.mockRestore();
      cosSpy.mockRestore();
    }
  });

  test("easedWay reuses prepared step across keys and rejects invalid products before preparation", (): void => {
    const keys: readonly IBaseKey[] = [
      { second: 0, value: [0], rate: null },
      { second: 1, value: [10], rate: null },
      { second: 2, value: [25], rate: null },
      { second: 3, value: [40], rate: null },
    ];
    const minSpy = vi.spyOn(AutoMovieGeometryMath, "bracketedMinimum");
    const bisSpy = vi.spyOn(AutoMovieGeometryMath, "bracketedBisection");
    try {
      const findings: StagedFinding[] = [];
      const laid = easedWay("scalar", keys, { type: "eased", peak: 0.4 }, [0], findings);
      assert.ok(laid !== null && laid.way !== null);
      assert.equal(findings.length, 0);
      assert.equal(minSpy.mock.calls.length, 0);
      assert.equal(bisSpy.mock.calls.length, 0);
      assert.deepEqual(laid.end.value, [40]);

      // Invalid product (>= 3) is refused with one finding.
      const refusedFindings: StagedFinding[] = [];
      const refused = easedWay(
        "scalar",
        [
          { second: 0, value: [0], rate: null },
          { second: 1, value: [10], rate: [35] },
        ],
        { type: "eased", peak: 0.4 },
        [0],
        refusedFindings,
      );
      assert.equal(refused, null);
      assert.equal(refusedFindings.length, 1);
    } finally {
      minSpy.mockRestore();
      bisSpy.mockRestore();
    }
  });
});
