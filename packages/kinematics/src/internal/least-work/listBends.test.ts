import { AutoMovieGeometryCubicPieceOperations as Cubic, AutoMovieGeometryMath as Angle } from "@automovie/geometry";
import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import assert from "node:assert/strict";
import { test } from "vitest";

import { chainCurves } from "../curve-writing/chainCurves";
import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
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

test("two cuts resolve a straight release in space but exceed finite joint limits", (): void => {
  const a = 0.375;
  const b = 0.5;
  const travel = 0.0386;
  const interval = { start: 0, end: 0.0156 };
  const distance = 0.001;
  const at = (u: number) => {
    const r = a + b - travel * u;
    const c = (r * r - a * a - b * b) / (2 * a * b);
    const knee = Angle.acos(c);
    const hip = -Angle.atan2(b * Angle.sin(knee), a + b * c);
    const speed = u === 0 ? 0 : r * travel / (interval.end * a * b * Angle.sin(knee));
    return [
      [Angle.degrees(hip), Angle.degrees(-speed * b * (a * c + b) / (r * r))],
      [Angle.degrees(knee), Angle.degrees(speed)],
    ] as const;
  };
  const miss = (cuts: number[]) => {
    const times = Float64Array.from(cuts, (u) => u * interval.end);
    const knots = cuts.map(at);
    const coordinates = [0, 1].map((axis) => {
      const coefficients = new Float64Array(4 * (cuts.length - 1));
      for (let i = 1; i < cuts.length; ++i)
        Cubic.writeCubicPiece(coefficients, 4 * (i - 1), times[i]! - times[i - 1]!,
          ...knots[i - 1]![axis]!, ...knots[i]![axis]!);
      return { kind: "scalar", width: 1, times, coefficients } as const;
    });
    let most = 0;
    for (let i = 1; i < cuts.length; ++i)
      for (let sample = 0; sample <= 10000; ++sample) {
        const h = (times[i]! - times[i - 1]!) * sample / 10000;
        const value = (axis: number) =>
          Angle.radians(Cubic.cubicValue(coordinates[axis]!.coefficients, 4 * (i - 1), h));
        const hip = value(0);
        const shin = hip + value(1);
        const asked = a + b - travel * (times[i - 1]! + h) / interval.end;
        most = Math.max(most, Angle.hypot(a * Angle.sin(hip) + b * Angle.sin(shin),
          a * Angle.cos(hip) + b * Angle.cos(shin) - asked));
      }
    return { most, coordinates };
  };
  assert.ok(miss([0, 1]).most > 0.012);
  assert.ok(miss([0, 1 / 16, 1]).most > 0.004);
  const { coordinates, most } = miss([0, 1 / 16, 1 / 4, 1]);
  assert.ok(most < 0.000757, String(most));
  assert.ok(miss([0, 1 / 16, 1 / 8, 1 / 4, 1 / 2, 1]).most < 0.000757);
  const knee = coordinates[1]!;
  assert.ok(Cubic.cubicRate(knee.coefficients, 0, knee.times[1]!) > 1080);
  assert.ok(Cubic.cubicAcceleration(knee.coefficients, 0, 0) > 10800);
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
