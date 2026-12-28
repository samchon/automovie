import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { layTrack } from "../approach-laying/layTrack";
import { prepareUnitStep } from "../approach-laying/prepareUnitStep";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createReachRig } from "../test/trial/createReachRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { playRounds } from "../test/trial/playRounds";
import { spanOf } from "../test/trial/spanOf";

test.each([0.343, 1 - 0.343])("a single hinge reaches its only greatest speed at share %d", (peak) => {
  for (const distance of [10, -10]) {
    const findings: StagedFinding[] = [];
    const step = prepareUnitStep(peak);
    const { curve } = layTrack({
      name: "turn", kind: "scalar", start: 0, value: Float64Array.of(0), rate: Float64Array.of(0),
      over: [], tolerance: TRIAL_SETTING.tolerance.angle,
      targets: [{
        number: 0, second: 1, value: Float64Array.of(distance), rate: Float64Array.of(0),
        time: { begin: 0, peak, share: 1, stop: null }, step, through: [], bows: false, beside: [],
      }],
    }, new Set(), findings);
    assert.deepEqual(findings, []);
    assert.ok(curve);
    // Tip speed is proportional to hinge rate. Acceleration on each cubic
    // is linear, so its signs at the ends and zero at the peak suffice.
    const sign = Math.sign(distance);
    const { times, coefficients } = curve;
    for (let i = 0; i + 1 < times.length; ++i) {
      const start = times[i]!;
      const end = times[i + 1]!;
      for (const at of [start, end]) {
        const acceleration = sign * (2 * coefficients[4 * i + 2]! + 6 * coefficients[4 * i + 3]! * (at - start));
        if (at < peak && at > 0) assert.ok(acceleration > 0);
        if (at > peak && at < 1) assert.ok(acceleration < 0);
      }
    }
    near(evaluateStagedCurve(curve, 0, 1)[0]!, 0, 1e-10, "starts at rest");
    near(evaluateStagedCurve(curve, peak, 2)[0]!, 0, 1e-10, "speed extremum");
    assert.ok(sign * evaluateStagedCurve(curve, peak, 1)[0]! > Math.abs(distance));
    near(evaluateStagedCurve(curve, 1, 1)[0]!, 0, 1e-10, "ends at rest");
    near(evaluateStagedCurve(curve, 1)[0]!, distance, 1e-10, "signed endpoint");
  }
});

/** Metres of each of the two bars. */
const BAR: number = 0.45;

/** Degrees at which shoulder and elbow rest, with the tip 0.3 m ahead of the shoulder and 0.2 m below it. */
const REST: readonly number[] = [-32.7, 132.8];

/** The tip goes on to 0.75 m ahead at the same height, as a hand goes to a glass on a table. */
const TARGET = { x: 0, y: -0.2, z: 0.75 };

/**
 * Share by which a speed has to change before anybody sees it.
 *
 * @reference [P. Werkhoven, H. P. Snippe and A. Toet, Visual processing of optic acceleration, Vision Research 32(12):2313-2329 (1992)](https://www.academia.edu/21209741/Visual_processing_of_optic_acceleration), abstract: 17 % for modulations of speed.
 */
const SEEN: number = 0.17;

const createArm =(): IAutoMovieRig => {
  const rig: IAutoMovieRig = createReachRig("arm", ["x", "x"], BAR, 0);
  return {
    ...rig,
    joints: rig.joints!.map((joint, index) => joint.motion.type !== "axes" ? joint : {
      ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, rest: REST[index]! })) },
    }),
  };
};

test.each([0, 0.035].flatMap((clear) => [false, true].map((base) => ({ clear, base }))))(
  "a reach that comes $clear m from above to its target has one greatest speed, base $base", ({ clear, base }): void => {
    const over: number = 1.21;
    const open = { type: "open" } as const;
    const { movement, violations, detail } = playRounds({
      ...TRIAL_SETTING, id: "reaches", end: atMoment("end"), bodies: [placeBody("arm", createArm(), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("meets", over), momentAt("end", 2),
        ...(base ? [baseOf("moves", "arm", spanOf(atMoment("begin"), atMoment("meets")), [
          { at: atMoment("begin"), values: REST.map((value, i) => ({ of: "h" + i, axis: "turn", value })) },
          // Equal bars subtend twice the angle between the first bar and the shoulder-to-tip ray.
          { at: atMoment("meets"), values: valuesAtTarget() },
        ], { pace: { type: "eased", peak: 0.343 } })] : []),
        meetAt("holds", spanOf(atMoment("meets"), atMoment("end")), offsetFrom(TRIAL_WORLD, TARGET), onBody("arm", "tip"), {
          hold: { turnX: open, turnY: open, turnZ: open },
          begin: { over: 0, clear, approach: { from: atMoment("begin"), pace: { type: "eased", peak: 0.343 } } },
        }),
      ],
    });
    const curves: readonly (IAutoMovieStagedCurve | null)[] = movement.pieces[0]!.coordinates;
    const tipAt = (second: number): { readonly y: number; readonly z: number; readonly speed: number } => {
      const [shoulder, elbow] = curves.map((curve) => evaluateStagedCurve(curve!, second, 0)[0]!);
      const [first, second_] = curves.map((curve) => AutoMovieGeometryMath.radians(evaluateStagedCurve(curve!, second, 1)[0]!));
      const [one, both] = [AutoMovieGeometryMath.radians(shoulder!), AutoMovieGeometryMath.radians(shoulder! + elbow!)];
      const [y, z] = [one, both].reduce(([down, ahead], angle) =>
        [down! - BAR * AutoMovieGeometryMath.sin(angle), ahead! + BAR * AutoMovieGeometryMath.cos(angle)], [0, 0]);
      const rise: number = -BAR * (AutoMovieGeometryMath.cos(one) * first! + AutoMovieGeometryMath.cos(both) * (first! + second_!));
      const go: number = -BAR * (AutoMovieGeometryMath.sin(one) * first! + AutoMovieGeometryMath.sin(both) * (first! + second_!));
      return { y: y!, z: z!, speed: Math.sqrt(rise * rise + go * go) };
    };
    const { distance } = TRIAL_SETTING.tolerance;
    near(tipAt(over).y, TARGET.y, distance, `height at the target ${detail}`);
    near(tipAt(over).z, TARGET.z, distance, `way at the target ${detail}`);
    if (clear > 0) assert.ok(tipAt(over - over / 4).y >= TARGET.y + clear - distance, `too low before it ${tipAt(over - over / 4).y} ${detail}`);
    assert.deepEqual(violations, [], detail);
    const steps: number = 300;
    const speeds: readonly number[] = Array.from({ length: steps + 1 }, (_, index) => tipAt((over * index) / steps).speed);
    const greatest: number = Math.max(...speeds);
    const at: number = speeds.indexOf(greatest);
    // Measure at the hand itself as well. A second local maximum can escape a bound on
    // the size of a rise, even when both maxima clearly exceed a tenth of the peak.
    const measured: number[] = [];
    for (let ms = 30; ms <= 1200; ms += 10) {
      const from = tipAt((ms - 1) / 1000);
      const to = tipAt((ms + 1) / 1000);
      const y = to.y - from.y;
      const z = to.z - from.z;
      measured.push(Math.sqrt(y * y + z * z) / 0.002);
    }
    const threshold = Math.max(...measured) / 10;
    const peaks = measured.flatMap((speed, i) =>
      i > 0 && i + 1 < measured.length && speed > threshold && speed > measured[i - 1]! && speed >= measured[i + 1]! ? [(30 + 10 * i) / 1000] : []);
    const profile = (seconds: readonly number[]) => seconds.map((second) => {
      const rates = curves.map((curve) => AutoMovieGeometryMath.radians(evaluateStagedCurve(curve, second, 1)[0]!));
      const acceleration = curves.map((curve) => AutoMovieGeometryMath.radians(evaluateStagedCurve(curve, second, 2)[0]!));
      const elbow = AutoMovieGeometryMath.radians(evaluateStagedCurve(curves[1], second)[0]!);
      const u = rates[0]!, w = u + rates[1]!, a = acceleration[0]!, b = acceleration[1]!;
      const cosine = AutoMovieGeometryMath.cos(elbow);
      // Half the derivative of squared tip speed, in square metres per cubic second.
      const dot = BAR * BAR * ((u + w * cosine) * a + (w + u * cosine) * (a + b) -
        u * w * AutoMovieGeometryMath.sin(elbow) * rates[1]!);
      return { second, tip: tipAt(second), rates, acceleration, dot };
    });
    // Keep the denser grid and centred difference of the palm observation independently
    // of the 10 ms grid. The two sample sets need not see the same local extrema.
    const times = Array.from({ length: 301 }, (_, i) => 0.03 + (1.2 - 0.03) * i / 300);
    const palm = times.map((time) => {
      const from = tipAt(time - 0.001);
      const to = tipAt(time + 0.001);
      return AutoMovieGeometryMath.hypot(to.y - from.y, to.z - from.z) / 0.002;
    });
    const peak = Math.max(...palm);
    const top = times.filter((_, i) => i > 0 && i + 1 < palm.length && palm[i]! > 0.1 * peak && palm[i]! > palm[i - 1]! && palm[i]! >= palm[i + 1]!);
    const via = over - over / 4;
    assert.equal(peaks.length, 1, JSON.stringify({
      base, clear, peaks, top, samples: profile([...peaks, via - 0.001, via, via + 0.05, over]), detail,
    }));
    near(peaks[0]! / over, 0.343, 0.057, "peak time as a fraction of the reach");
    assert.equal(top.length, 1, JSON.stringify({ base, clear, top, peak, samples: profile(top), detail }));
    near(top[0]! / over, 0.343, 0.057, "peak time of the palm");
    if (base) {
      const centred = curves.map((curve) => {
        const values = times.map((time) => evaluateStagedCurve(curve!, time, 0)[0]!);
        const mean = values.reduce((total, value) => total + value, 0) / values.length;
        return values.map((v) => v - mean);
      });
      const dot = (i: number, j: number) => centred[i]!.reduce((total, v, k) => total + v * centred[j]![k]!, 0);
      const correlation = dot(0, 1) / Math.sqrt(dot(0, 0) * dot(1, 1));
      assert.ok(correlation <= -0.95, JSON.stringify({ correlation, peak }));
      for (const [i, { value }] of valuesAtTarget().entries())
        near(evaluateStagedCurve(curves[i]!, over, 0)[0]!, value, TRIAL_SETTING.tolerance.angle, "angle at contact");
    }
    const again: number = Math.max(...[speeds.slice(0, at + 1).reverse(), speeds.slice(at)].map(riseOf));
    assert.ok(again <= SEEN, `the speed rises again by ${again} ${JSON.stringify(speeds.filter((_, index) => index % 15 === 0))} ${detail}`);
  },
);

function valuesAtTarget() {
  const half = AutoMovieGeometryMath.acos(AutoMovieGeometryMath.hypot(TARGET.y, TARGET.z) / (2 * BAR));
  const aim = AutoMovieGeometryMath.atan2(-TARGET.y, TARGET.z);
  return [aim - half, 2 * half].map((angle, i) => ({ of: "h" + i, axis: "turn", value: AutoMovieGeometryMath.degrees(angle) }));
}

/** The most by which a speed rises again on its way from the greatest one down to a tenth of it, as a share of the mean of both. */
function riseOf(speeds: readonly number[]): number {
  let low: number = Infinity;
  let most: number = 0;
  for (const speed of speeds) {
    if (speed < speeds[0]! / 10) break;
    low = Math.min(low, speed);
    most = Math.max(most, (2 * (speed - low)) / (speed + low));
  }
  return most;
}
