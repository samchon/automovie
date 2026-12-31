import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import assert from "node:assert/strict";
import { test } from "vitest";

import { chainCurves } from "../curve-writing/chainCurves";
import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { halveSpan } from "../span-correcting/halveSpan";
import { numberUnknowns } from "../staging-reading/numberUnknowns";
import { drawChain } from "../test/drawChain";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { listBends } from "./listBends";

test("a hinge bends as soon as what it carries leaves the tolerance of a place", (): void => {
  const interval = { start: 0, end: 2 };
  // A cubic over both seconds could stray from this jump of 2 degrees per second by 4 / 27 of it times 2 s, so by 0.6 degrees.
  const corner = chainCurves([lineCurve("scalar", 0, 1, [0], [1]), lineCurve("scalar", 1, 2, [1], [0])]);
  const bendsOf = (lengths: readonly number[], hinge: number): readonly number[] =>
    withTimed({
      ...TRIAL_SETTING, id: "corner", end: atMoment("end"),
      bodies: [placeBody("arm", drawChain("arm", lengths.map((length) => ({ length }))), { place: TRIAL_ORIGIN })],
      statements: [momentAt("begin", 0), momentAt("end", 2)],
    }, ({ staging }) => {
      const pieces: AutoMovieKinematicsBaseChecking.IProps["pieces"] = [{
        body: 0, interval, holder: -1,
        place: standCurve("place", [0, 0, 0], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval),
        coordinates: lengths.map((_, index) => (index === hinge ? corner : null)), still: new Float64Array(lengths.length),
      }];
      return listBends({ staging, pieces }, numberUnknowns(staging), new Set([1 + hinge]), interval).map(({ second }) => second);
    });
  // That is within the angle, moves a tip at 0.3 m by 3.1 mm and one at 1 m by 10.3 mm.
  assert.deepEqual([bendsOf([0.3], 0), bendsOf([1], 0), bendsOf([0.7, 0.3], 0), bendsOf([0.7, 0.3], 1)], [[], [1], [1], []]);
});

test("a continuous acceleration can still need one solve at the bend of a carried tip", () => {
  const interval = { start: 0, end: 2 };
  withTimed({
    ...TRIAL_SETTING, id: "tip", end: atMoment("end"),
    bodies: [placeBody("arm", drawChain("arm", [{ length: 0.7 }, { length: 0.3 }]), { place: TRIAL_ORIGIN })],
    statements: [momentAt("begin", 0), momentAt("end", 2)],
  }, ({ staging }) => {
    // The first cubic is t³. Continuing it exactly, or adding ±2(t−1)³,
    // leaves position, velocity and acceleration identical across the join.
    // The latter misses by half a degree, or 8.7 mm at 1 m and 2.6 mm at 0.3 m.
    for (const change of [0, -2, 2]) {
      const curve = {
        kind: "scalar" as const, width: 1 as const, times: Float64Array.of(0, 1, 2),
        coefficients: Float64Array.of(0, 0, 0, 1, 1, 3, 3, 1 + change),
      };
      const pieces: AutoMovieKinematicsBaseChecking.IProps["pieces"] = [{
        body: 0, interval, holder: -1, still: new Float64Array(2),
        place: standCurve("place", [0, 0, 0], interval), attitude: null,
        coordinates: [curve, curve],
      }];
      for (const axes of [[0], [1], [0, 1], [1, 0]]) {
        const bends = listBends({ staging, pieces }, numberUnknowns(staging),
          new Set(axes.map((axis) => axis + 1)), interval);
        const needed = change !== 0 && axes.includes(0);
        assert.deepEqual(bends.map(({ second, rate, acceleration }) => [second, rate, acceleration]),
          needed ? [[1, 0, 0]] : []);
        const divided = halveSpan({
          span: {
            interval, violated: interval, violations: Int32Array.of(0), statements: Int32Array.of(0),
            worst: 0.75, seconds: Float64Array.of(0, 2), bends,
            unknowns: [{ body: 0, root: false, coordinates: Int32Array.from(axes) }],
          },
          between: [], corrections: [], swings: [], findings: [], halved: [], under: null,
          knots: [0, 2].map((second) => ({ second, pose: { bodies: [] }, asked: [], parts: [] })),
        }, [{
          of: { type: "statement", statement: { path: ["held"], passes: [] } },
          statement: 0, bodies: Int32Array.of(0), interval, worst: 0.75, remains: { value: 0.01, unit: "m" },
        }], ["arm"]);
        assert.deepEqual(divided.work.between, needed ? [1] : [0.75]);
        assert.deepEqual(divided.work.halved, needed ? [] : [interval]);
      }
    }
  });
});

test("two cuts resolve a straight release in space but exceed finite joint limits", (): void => {
  const a = 0.375;
  const b = 0.5;
  const travel = 0.0386;
  const interval = { start: 0, end: 0.0156 };
  const distance = 0.001;
  const at = (u: number) => {
    const r = a + b - travel * u;
    const c = (r * r - a * a - b * b) / (2 * a * b);
    const knee = AutoMovieGeometryMath.acos(c);
    const hip = -AutoMovieGeometryMath.atan2(b * AutoMovieGeometryMath.sin(knee), a + b * c);
    const speed = u === 0 ? 0 : r * travel / (interval.end * a * b * AutoMovieGeometryMath.sin(knee));
    return [
      [AutoMovieGeometryMath.degrees(hip), AutoMovieGeometryMath.degrees(-speed * b * (a * c + b) / (r * r))],
      [AutoMovieGeometryMath.degrees(knee), AutoMovieGeometryMath.degrees(speed)],
    ] as const;
  };
  const miss = (cuts: number[]) => {
    const times = Float64Array.from(cuts, (u) => u * interval.end);
    const knots = cuts.map(at);
    const coordinates = [0, 1].map((axis) => {
      const coefficients = new Float64Array(4 * (cuts.length - 1));
      for (let i = 1; i < cuts.length; ++i)
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 4 * (i - 1), times[i]! - times[i - 1]!,
          ...knots[i - 1]![axis]!, ...knots[i]![axis]!);
      return { kind: "scalar", width: 1, times, coefficients } as const;
    });
    let most = 0;
    let upper = 0;
    let fastest = 0;
    let sharpest = 0;
    for (let i = 1; i < cuts.length; ++i) {
      const index = 4 * (i - 1);
      const duration = times[i]! - times[i - 1]!;
      const hipCurve = coordinates[0]!.coefficients;
      const kneeCurve = coordinates[1]!.coefficients;
      const shinCurve = hipCurve.map((value, k) => value + kneeCurve[k]!);
      const limits = (curve: Float64Array) => {
        const first = AutoMovieGeometryCubicPieceOperations.cubicAcceleration(curve, index, 0);
        const last = AutoMovieGeometryCubicPieceOperations.cubicAcceleration(curve, index, duration);
        const ends = [0, duration];
        if (first * last < 0) ends.push(duration * first / (first - last));
        return {
          speed: Math.max(...ends.map((h) => Math.abs(AutoMovieGeometryCubicPieceOperations.cubicRate(curve, index, h)))),
          acceleration: Math.max(Math.abs(first), Math.abs(last)),
        };
      };
      const knee = limits(kneeCurve);
      fastest = Math.max(fastest, knee.speed);
      sharpest = Math.max(sharpest, knee.acceleration);
      // The target is linear. A rotating bar's tip accelerates by at most
      // length × (|angular acceleration| + angular speed²). For the sum,
      // linear interpolation then misses by at most max |a| dt² / 8.
      const bound = (curve: Float64Array): number => {
        const { acceleration, speed } = limits(curve);
        const radians = AutoMovieGeometryMath.radians(speed);
        return AutoMovieGeometryMath.radians(acceleration) + radians * radians;
      };
      const acceleration = a * bound(hipCurve) + b * bound(shinCurve);
      const count = Math.max(1, Math.ceil(duration * Math.sqrt(acceleration / (8 * 1e-7))));
      const step = duration / count;
      const between = acceleration * step * step / 8;
      let peak = 0;
      for (let sample = 0; sample <= count; ++sample) {
        const h = duration * sample / count;
        const hip = AutoMovieGeometryMath.radians(AutoMovieGeometryCubicPieceOperations.cubicValue(hipCurve, index, h));
        const shin = AutoMovieGeometryMath.radians(AutoMovieGeometryCubicPieceOperations.cubicValue(shinCurve, index, h));
        const asked = a + b - travel * (times[i - 1]! + h) / interval.end;
        peak = Math.max(peak, AutoMovieGeometryMath.hypot(a * AutoMovieGeometryMath.sin(hip) + b * AutoMovieGeometryMath.sin(shin),
          a * AutoMovieGeometryMath.cos(hip) + b * AutoMovieGeometryMath.cos(shin) - asked));
      }
      most = Math.max(most, peak);
      upper = Math.max(upper, peak + between);
    }
    return { most, upper, fastest, sharpest, coordinates };
  };
  assert.ok(miss([0, 1]).most > 0.012);
  assert.ok(miss([0, 1 / 16, 1]).most > 0.004);
  const { coordinates, upper, fastest, sharpest } = miss([0, 1 / 16, 1 / 4, 1]);
  assert.ok(upper < 0.000757, String(upper));
  assert.ok(fastest > 1080 && sharpest > 10800);
  assert.ok(miss([0, 1 / 16, 1 / 8, 1 / 4, 1 / 2, 1]).upper < 0.000757);
  const knee = coordinates[1]!;
  assert.ok(AutoMovieGeometryCubicPieceOperations.cubicRate(knee.coefficients, 0, knee.times[1]!) > 1080);
  assert.ok(AutoMovieGeometryCubicPieceOperations.cubicAcceleration(knee.coefficients, 0, 0) > 10800);
  withTimed({
    ...TRIAL_SETTING, tolerance: { ...TRIAL_SETTING.tolerance, distance },
    id: "release", end: atMoment("end"),
    bodies: [placeBody("leg", drawChain("leg", [{ length: a }, { length: b }]), { place: TRIAL_ORIGIN })],
    statements: [momentAt("begin", 0), momentAt("end", interval.end)],
  }, ({ staging }) => {
    const pieces: AutoMovieKinematicsBaseChecking.IProps["pieces"] = [{
      body: 0, interval, holder: -1,
      place: standCurve("place", [0, 0, 0], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      coordinates, still: new Float64Array(2),
    }];
    const bends = listBends({ staging, pieces }, numberUnknowns(staging), new Set([1, 2]), interval);
    assert.deepEqual(bends.map(({ second }) => second), [interval.end / 16, interval.end / 4]);
  });
});
