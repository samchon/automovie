import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces, IAutoMovieResolvedPose, IAutoMovieResolvedSpan, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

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

describe("joinSpan clear-lift acceleration easing", (): void => {
  const peakOf = (curve: NonNullable<IAutoMovieResolvedPieces["coordinates"][number]>): number =>
    Math.max(
      ...Array.from(curve.times.slice(1), (end, i) =>
        Math.max(
          Math.abs(Cubic.cubicAcceleration(curve.coefficients, 4 * i, 0)),
          Math.abs(Cubic.cubicAcceleration(curve.coefficients, 4 * i, end - curve.times[i]!)),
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
    assert.ok(peak <= 10800, `expected eased peak <= 10800 strictly, got ${peak}`);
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

  test("easeContactGap never rounds above limits.acceleration on Social 1-pass and 2-pass landing intervals", (): void => {
    for (const [start, end] of [
      [0.44921392260398757, 0.5],
      [1.4492139226039853, 1.5],
    ] as const) {
      const h = end - start;
      for (const [q1, v1] of [[8, 100], [5.5, 320]] as const) {
        const coefficients = new Float64Array(4);
        Cubic.writeCubicPiece(coefficients, 0, h, 0, 0, q1, v1);
        const raw: IAutoMovieStagedCurve = {
          kind: "scalar",
          width: 1,
          times: Float64Array.of(start, end),
          coefficients,
        };
        assert.ok(peakOf(raw) > 10800, "old-red precondition: raw Hermite must exceed 10800");
        const eased = easeContactGap(raw, {
          least: -170,
          most: 170,
          speed: Infinity,
          acceleration: 10800,
        }, 0.5);
        assert.ok(eased !== null, `expected easeContactGap to succeed on [${start}, ${end}]`);
        const peak = peakOf(eased);
        assert.ok(peak <= 10800, `expected strict <= 10800 on [${start}, ${end}], got ${peak}`);
      }
    }
  });
});
