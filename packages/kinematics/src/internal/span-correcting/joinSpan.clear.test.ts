import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieResolvedPieces, IAutoMovieResolvedPose, IAutoMovieResolvedSpan, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { countPassed } from "../approach-laying/countPassed";
import { standCurve } from "../curve-writing/standCurve";
import { drawChain } from "../test/drawChain";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import type { ISolvedKnot } from "./ISolvedKnot";
import { easeContactGap } from "./easeContactGap";
import { joinSpan } from "./joinSpan";
import { layFree } from "./layFree";

describe("joinSpan clear-lift acceleration easing", (): void => {
  const peakOf = (curve: NonNullable<IAutoMovieResolvedPieces["coordinates"][number]>): number =>
    Math.max(
      ...Array.from(curve.times.slice(1), (end, i) =>
        Math.max(
          Math.abs(AutoMovieGeometryCubicPieceOperations.cubicAcceleration(curve.coefficients, 4 * i, 0)),
          Math.abs(AutoMovieGeometryCubicPieceOperations.cubicAcceleration(curve.coefficients, 4 * i, end - curve.times[i]!)),
        ),
      ),
    );

  const runClear = (acceleration: number) => {
    const start = 3.3179256414037184;
    const mid = 3.354909495493588;
    const end = 3.5;
    const q0 = 70.01943418155616;
    const q1 = 75.1141227917972;
    const v1 = 112.708145021;
    const chain = drawChain("leg", [{ length: 0.3, freedom: { speed: 1080, acceleration } }]);
    const timed = timeStaging({
      ...TRIAL_SETTING,
      id: "clear-lift",
      end: atMoment("end"),
      bodies: [placeBody("leg", chain, { values: [{ of: "joint-1", axis: "turn", value: q0 }] }, true)],
      statements: [momentAt("begin", 0), momentAt("end", end)],
    });
    const interval = { start, end };
    const unknowns = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
    const span: IAutoMovieResolvedSpan & { readonly between: "clear" } = {
      interval,
      violated: interval,
      worst: start,
      violations: new Int32Array(0),
      statements: new Int32Array(0),
      seconds: Float64Array.of(mid),
      unknowns,
      between: "clear",
    };
    const below: IAutoMovieResolvedPieces = {
      body: 0,
      interval: { start: 0, end },
      holder: -1,
      still: Float64Array.of(q0),
      coordinates: [null],
      place: standCurve("place", [0, 0, 0], { start: 0, end }),
      attitude: standCurve("attitude", [0, 0, 0, 1], { start: 0, end }),
    };
    const pose: IAutoMovieResolvedPose = {
      bodies: [{
        body: 0,
        root: TRIAL_ORIGIN,
        velocity: null,
        values: Float64Array.of(q1),
        rates: Float64Array.of(v1),
      }],
    };
    const knots: readonly ISolvedKnot[] = [{
      second: mid,
      pose,
      asked: [{ unknowns, statements: new Int32Array(0), after: new Int32Array(0) }],
      parts: [{ pose, answers: [], limits: [], rounds: 1, stopped: "settled", eased: true }],
    }];
    const joined = joinSpan(timed, span, [below], knots);
    assert.deepEqual(joined.findings, []);
    const delta = joined.corrections[0]!.coordinates[0]!;
    return { start, mid, end, q0, q1, v1, delta };
  };

  test("eases an excessive clear-lift Hermite acceleration when the fixed-endpoint minimum fits, and refuses infeasible limits", (): void => {
    // Raw Hermite cubic on [3.31792564, 3.35490950] has aRight = 16253.31 deg/s^2 > 10800,
    // while the fixed-endpoint minimum is 9755.84 deg/s^2 < 10800.
    const eased = runClear(10800);
    const peak = peakOf(eased.delta);
    assert.ok(peak <= 10800 + 1e-6, `expected eased peak <= 10800, got ${peak}`);
    // Endpoint values and velocities remain unchanged.
    near(evaluateStagedCurve(eased.delta, eased.start, 0)[0]!, 0, 1e-9, "start delta");
    near(evaluateStagedCurve(eased.delta, eased.start, 1)[0]!, 0, 1e-9, "start rate");
    near(evaluateStagedCurve(eased.delta, eased.mid, 0)[0]!, eased.q1 - eased.q0, 1e-9, "mid delta");
    near(evaluateStagedCurve(eased.delta, eased.mid, 1)[0]!, eased.v1, 1e-9, "mid rate");

    // Positive control: when the limit is below the fixed-endpoint minimum (9000 < 9755.84),
    // easeContactGap refuses to alter the curve rather than hiding an infeasible limit.
    const infeasible = runClear(9000);
    assert.ok(peakOf(infeasible.delta) > 16000, "infeasible limit must keep the raw Hermite violation");
  });

  test("eases an infeasible fixed-rate clear lift across its interior hold knot while preserving clearance", (): void => {
    const start = 3.3179256414037184;
    const mid = 3.363444231052789;
    const end = 3.5;
    const q0 = 70.01943418155616;
    const q1 = 75.63203418155616; // delta = 5.6126 deg over 0.0455186 s -> fixed v1=0 least = 10835.5 > 10800
    const runHold = (acceleration: number) => {
      const chain = drawChain("leg", [{ length: 0.3, freedom: { speed: 1080, acceleration } }]);
      const timed = timeStaging({
        ...TRIAL_SETTING,
        id: "clear-lift-hold",
        end: atMoment("end"),
        bodies: [placeBody("leg", chain, { values: [{ of: "joint-1", axis: "turn", value: q0 }] }, true)],
        statements: [momentAt("begin", 0), momentAt("end", end)],
      });
      const interval = { start, end };
      const unknowns = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
      const span: IAutoMovieResolvedSpan & { readonly between: "clear" } = {
        interval,
        violated: { start: mid, end },
        worst: start,
        violations: new Int32Array(0),
        statements: new Int32Array(0),
        seconds: Float64Array.of(mid, end),
        unknowns,
        between: "clear",
      };
      const below: IAutoMovieResolvedPieces = {
        body: 0,
        interval: { start: 0, end },
        holder: -1,
        still: Float64Array.of(q0),
        coordinates: [null],
        place: standCurve("place", [0, 0, 0], { start: 0, end }),
        attitude: standCurve("attitude", [0, 0, 0, 1], { start: 0, end }),
      };
      const pose: IAutoMovieResolvedPose = {
        bodies: [{
          body: 0,
          root: TRIAL_ORIGIN,
          velocity: null,
          values: Float64Array.of(q1),
          rates: Float64Array.of(0),
        }],
      };
      const knots: readonly ISolvedKnot[] = [mid, end].map((second) => ({
        second,
        pose,
        asked: [{ unknowns, statements: new Int32Array(0), after: new Int32Array(0) }],
        parts: [{ pose, answers: [], limits: [], rounds: 1, stopped: "settled", eased: true }],
      }));
      const joined = joinSpan(timed, span, [below], knots);
      assert.deepEqual(joined.findings, []);
      return joined.corrections[0]!.coordinates[0]!;
    };

    const eased = runHold(10800);
    const peak = peakOf(eased);
    const within10800 = 10800 * (1 + AutoMovieGeometryMath.pow(2, -30));
    assert.ok(peak <= within10800, `expected eased peak <= 10800 * WITHIN, got ${peak}`);
    // Endpoint values, outer velocities and lift knot value remain unchanged.
    near(evaluateStagedCurve(eased, start, 0)[0]!, 0, 1e-9, "start delta");
    near(evaluateStagedCurve(eased, start, 1)[0]!, 0, 1e-9, "start rate");
    near(evaluateStagedCurve(eased, mid, 0)[0]!, q1 - q0, 1e-9, "mid delta");
    near(evaluateStagedCurve(eased, end, 0)[0]!, q1 - q0, 1e-9, "end delta");
    near(evaluateStagedCurve(eased, end, 1)[0]!, 0, 1e-9, "end rate");
    // Clearance hold on [mid, end] stays at or above the lifted value (never dips toward contact).
    for (const share of [0.25, 0.5, 0.75]) {
      const at = mid + share * (end - mid);
      assert.ok(evaluateStagedCurve(eased, at, 0)[0]! >= q1 - q0 - 1e-9, `dipped below lift at ${at}`);
    }

    // Positive control: infeasible even with free interior rate (5000 < 7450) refuses to hide the violation.
    const infeasible = runHold(5000);
    assert.ok(peakOf(infeasible) > 16000, "infeasible limit must keep the raw Hermite violation");
  });

  test("easeContactGap skips +1/+2 ULP rounding in one pass, repairs true excess within curve rounding, and rejects hard violations", (): void => {
    const within = 1 + AutoMovieGeometryMath.pow(2, -30);
    const limits = { least: -170, most: 170, speed: Infinity, acceleration: 10800 };

    // +1/+2 ULP above 10800 across 8 and 16 spans: single pass over times, zero splits.
    for (const count of [8, 16]) {
      const knots = Float64Array.from({ length: count + 1 }, (_, i) => i / 16);
      const coefficients = new Float64Array(count * 4);
      coefficients[2] = 10800.000000000002 / 2;
      coefficients[6] = -10800.000000000004 / 2;
      let timeReads = 0;
      const times = new Proxy(knots, {
        get(target, key) {
          if (key !== "length") ++timeReads;
          return Reflect.get(target, key, target);
        },
      });
      const skipped = easeContactGap({ kind: "scalar", width: 1, times, coefficients }, limits, 0.5);
      assert.equal(skipped, null, "rounding within 2^-30 must skip splitting");
      assert.ok(timeReads <= count + 1, `expected single pass (<= ${count + 1} reads), got ${timeReads}`);
    }

    // True excess on Social 1-pass and 2-pass intervals is repaired within 10800 * WITHIN and countPassed === 0.
    for (const [start, end] of [
      [0.44921392260398757, 0.5],
      [1.4492139226039853, 1.5],
    ] as const) {
      const h = end - start;
      for (const [q1, v1] of [[8, 100], [5.5, 320]] as const) {
        const coefficients = new Float64Array(4);
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 0, h, 0, 0, q1, v1);
        const raw: IAutoMovieStagedCurve = {
          kind: "scalar",
          width: 1,
          times: Float64Array.of(start, end),
          coefficients,
        };
        assert.ok(peakOf(raw) > 10800 * within, "old-red precondition: raw Hermite must exceed limit");
        const eased = easeContactGap(raw, limits, 0.5);
        assert.ok(eased !== null, `expected easeContactGap to repair true excess on [${start}, ${end}]`);
        assert.equal(countPassed(eased, limits, 0.5), 0);
        const peak = peakOf(eased);
        assert.ok(peak <= 10800 * within, `expected peak <= 10800 * WITHIN on [${start}, ${end}], got ${peak}`);

        // Hard limit control: tight position range rejects the repair rather than violating range.
        const outOfRange = easeContactGap(raw, { ...limits, least: 0, most: 1 }, 0.5);
        assert.equal(outOfRange, null, "hard position range violation must still be rejected");
      }
    }
  });

  test("layFree preserves curve identity on Social +1/+2 ULP extrema at both 1 ms walk budget and zero time allowance while repairing true excess", (): void => {
    const within = 1 + AutoMovieGeometryMath.pow(2, -30);
    const rig = drawChain("knee", [{
      length: 0.4,
      freedom: {
        range: { least: -170, most: 170 },
        rest: 0,
        acceleration: 10800,
      },
    }]);
    const baseTimed = timeStaging({
      ...TRIAL_SETTING,
      id: "social-caller",
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
      end: atMoment("end"),
      bodies: [placeBody("walker", rig, { place: TRIAL_ORIGIN }, true)],
      statements: [momentAt("begin", 0), momentAt("end", 2)],
    });
    for (const timeTol of [0.001, 0]) {
      const timed = timeTol === 0.001
        ? baseTimed
        : {
            ...baseTimed,
            staging: {
              ...baseTimed.staging,
              staging: {
                ...baseTimed.staging.staging,
                tolerance: { ...baseTimed.staging.staging.tolerance, time: 0 },
              },
            },
          };
      const zeroBelow: IAutoMovieResolvedPieces = {
        body: 0,
        interval: { start: 0, end: 2 },
        holder: -1,
        place: standCurve("place", [0, 0, 0], { start: 0, end: 2 }),
        attitude: standCurve("attitude", [0, 0, 0, 1], { start: 0, end: 2 }),
        coordinates: [standCurve("scalar", [0], { start: 0, end: 2 })],
        still: Float64Array.of(0),
      };
      // Both Social 1-pass (+1 ULP) and 2-pass (+2 ULP) landing extrema pass layFree untouched.
      for (const [start, end, accel] of [
        [0.44921392260398757, 0.5, 10800.000000000002],
        [1.4492139226039853, 1.5, -10800.000000000004],
      ] as const) {
        const ulpCurve: IAutoMovieStagedCurve = {
          kind: "scalar",
          width: 1,
          times: Float64Array.of(start, end),
          coefficients: Float64Array.of(0, 0, accel / 2, 0),
        };
        const part: IAutoMovieResolvedPieces = {
          ...zeroBelow,
          interval: { start, end },
          coordinates: [ulpCurve],
        };
        const out = layFree(timed, [zeroBelow], part, [start, end], undefined, [], true);
        assert.equal(out, part, `expected layFree to skip splitting at time=${timeTol} for accel=${accel}`);
      }

      // True excess (+8 deg/s^2 over 10800 on [0.44921392260398757, 0.5]) is repaired by layFree.
      const start = 0.44921392260398757;
      const end = 0.5;
      const h = end - start;
      const rawCoeffs = new Float64Array(4);
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(rawCoeffs, 0, h, 0, 0, 5.5, 320);
      const excessCurve: IAutoMovieStagedCurve = {
        kind: "scalar",
        width: 1,
        times: Float64Array.of(start, end),
        coefficients: rawCoeffs,
      };
      const excessPart: IAutoMovieResolvedPieces = {
        ...zeroBelow,
        interval: { start, end },
        coordinates: [excessCurve],
      };
      const repaired = layFree(timed, [zeroBelow], excessPart, [start, end], undefined, [], true);
      assert.notEqual(repaired, excessPart, `expected layFree to repair true excess at time=${timeTol}`);
      const peak = peakOf(repaired.coordinates[0]!);
      assert.ok(peak <= 10800 * within, `expected repaired peak <= 10800 * WITHIN, got ${peak}`);
    }
  });
});
