import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces, IAutoMovieResolvedPose, IAutoMovieResolvedSpan } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { acceptStaged } from "../test/acceptStaged";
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
import { halveSpan } from "./halveSpan";
import { joinSpan } from "./joinSpan";

/** Ten degrees each second. Stopping each time needs at least 40 degrees/s², from a triangular speed profile. */
function turn(fixed: boolean, cut?: number) {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "hinge", end: atMoment("end"),
    bodies: [placeBody("bar", drawChain("bar", [{ length: 1, freedom: { speed: 20, acceleration: 36 } }]), {}, true)],
    statements: [momentAt("start", 0), momentAt("end", 4)],
  });
  const interval = { start: 0, end: 4 };
  const unknowns = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
  const span: IAutoMovieResolvedSpan = {
    interval, violated: interval, worst: 0, violations: new Int32Array(0), statements: new Int32Array(0),
    seconds: Float64Array.of(0, 1, 2, 3, 4), unknowns,
  };
  const below: IAutoMovieResolvedPieces = {
    body: 0, interval, holder: -1, still: new Float64Array(1), coordinates: [null],
    place: standCurve("place", [0, 0, 0], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval),
  };
  const knots = Array.from(span.seconds, (second): ISolvedKnot => {
    const pose: IAutoMovieResolvedPose = {
      bodies: [{ body: 0, root: TRIAL_ORIGIN, velocity: null, values: Float64Array.of(10 * second), rates: Float64Array.of(0) }],
    };
    return {
      second, pose, ...(second === cut ? { before: pose } : {}),
      asked: [{ unknowns, statements: new Int32Array(0), after: new Int32Array(0) }],
      parts: [{
        pose, answers: [], limits: [], rounds: 1, stopped: "settled", eased: true,
        ...(fixed ? {} : { freeRates: Int32Array.of(0) }),
      }],
    };
  });
  const joined = joinSpan(timed, span, [below], knots);
  assert.deepEqual(joined.findings, []);
  const curve = joined.corrections[0]!.coordinates[0]!;
  const { violations } = acceptStaged(timed.passes.checkBase("bar", {
    staging: timed.staging, schedule: timed.schedule, reads: timed.reads, interval, last: null,
    pieces: [{ ...below, coordinates: [curve] }], masses: [], clearances: [], wanted: [],
  }));
  const work = { span, ...joined, knots, between: [], halved: [], under: null };
  const divisions = halveSpan(work, violations, ["bar"]).work.between.length;
  const peak = Math.max(...Array.from(curve.times.slice(1), (end, i) => Math.max(
    Math.abs(Cubic.cubicAcceleration(curve.coefficients, 4 * i, 0)),
    Math.abs(Cubic.cubicAcceleration(curve.coefficients, 4 * i, end - curve.times[i]!)),
  )));
  for (const second of span.seconds)
    near(evaluateStagedCurve(curve, second)[0]!, 10 * second, 1e-10, "held angle");
  return { divisions, peak, rates: Array.from(span.seconds, (at) => evaluateStagedCurve(curve, at, 1)[0]!) };
}

test("one hinge passes five poses without acceleration divisions only when the rates are free", () => {
  const held = turn(true);
  const free = turn(false);
  assert.deepEqual([held.divisions, free.divisions], [4, 0], JSON.stringify({ held, free }));
  assert.ok(free.peak <= held.peak);
  // Clamped at both ends, 4v1 + v2 = 60 and 2v1 + 4v2 = 60, by continuity of acceleration.
  near(free.peak, 240 / 7, 1e-9, "peak acceleration");
  for (const [i, rate] of [0, 90 / 7, 60 / 7, 90 / 7, 0].entries())
    near(free.rates[i]!, rate, 1e-10, "through rate");
});

test("a rate with a separate incoming side divides the fit even if both sides happen to agree", () => {
  const cut = turn(false, 2);
  assert.equal(cut.rates[2], 0);
  near(cut.rates[1]!, 15, 1e-10, "before the cut");
  near(cut.rates[3]!, 15, 1e-10, "after the cut");
});
