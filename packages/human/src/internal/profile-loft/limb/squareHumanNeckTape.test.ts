import { AutoMovieGeometryMath, AutoMovieGeometryTolerance } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { squareHumanNeckTape } from "./squareHumanNeckTape";
import { tapeHumanPlane } from "./tapeHumanPlane";

/** Rotation of the tape plane about the transverse axis. */
function tilt(degrees: number) {
  const half = degrees * Math.PI / 360;
  return { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) };
}

test("the moving plane locates a bracketed neck minimum and remeasures its length", () => {
  const calls: number[] = [];
  const value = squareHumanNeckTape(([, y, z], motion) => {
    assert.ok(motion);
    const angle = Math.atan2(z, y) * 180 / Math.PI;
    const d = angle - 28;
    calls.push(angle);
    motion.slope = 2 * d * (y * motion.normal[2] - z * motion.normal[1]) * 180 / Math.PI;
    return 380 + d * d;
  }, 45, true);
  assert.equal(value, 380);
  assert.equal(calls.length, 4);
  assert.ok(Math.abs(calls[3]! - 28) < 1e-10);
});

test("the oblique tape includes the final angular and relative size boundaries", () => {
  for (const [error, pass] of [[0.499, true], [0.5, true], [0.501, false]] as const) {
    assert.equal(AutoMovieGeometryTolerance.withinRotation(tilt(360 - error), tilt(0)), pass);
    assert.equal(AutoMovieGeometryTolerance.withinSize(100 - error, 100), pass);
    // The nape lies on the axis in a centred local coordinate.
    // For a zero offset the reference extent is the neck diameter.
    assert.equal(AutoMovieGeometryTolerance.withinSize(error, 0, 100), pass);
    assert.equal(AutoMovieGeometryTolerance.withinPosition({ x: 0, y: error, z: 0 }, { x: 0, y: 0, z: 0 }, 100), pass);
  }
  assert.ok(AutoMovieGeometryTolerance.withinRotation(tilt(-360), tilt(0)));
});

test.each([24, 48])("share %i neck intervals across the fitted tape without changing its final cut", (count) => {
  const radius = 50;
  const diameter = 2 * radius;
  const circumference = Math.PI * diameter;
  const radians = Math.PI / 180;
  const costs = [];
  for (const axis of [22.7, 31.2, 22.7]) {
    const lean = radians * axis;
    const c = Math.cos(lean);
    const s = Math.sin(lean);
    const point: AutoMovieVector3Tuple = [0, 0, radius / c];
    const fit = (share: boolean) => {
      let reads = 0;
      const tube = {
        at(y: number, turn: number): AutoMovieVector3Tuple {
          ++reads;
          const angle = turn * radians;
          return [radius * Math.cos(angle), y, (y * s + radius * Math.sin(angle)) / c];
        },
      };
      const prepare = () => tapeHumanPlane.over(tube, -20, 100, 120 / count);
      const shared = share ? prepare() : undefined;
      assert.equal(reads, 0);
      let best = Infinity;
      let degrees = NaN;
      const samples: (number | null)[] = [];
      const girth = squareHumanNeckTape((normal) => {
        const length = (shared ?? prepare())({ point, normal });
        samples.push(length);
        if (length !== null && length < best) {
          best = length;
          degrees = Math.atan2(normal[2], normal[1]) / radians;
        }
        return length;
      });
      assert.ok(girth !== null);
      return { reads, result: { girth, degrees, samples } };
    };
    const cold = fit(false);
    const shared = fit(true);
    assert.deepEqual(shared.result, cold.result);
    const bound = 36 * (count + 1);
    costs.push([shared.reads, cold.reads, bound]);
    assert.ok(shared.reads <= bound && cold.reads > bound, JSON.stringify(costs));
    const { girth, degrees } = shared.result;
    // Fixed transverse axis, so one wrapped angle is the full rotation.
    // Intersect the selected plane with the opposite generator.
    // In a truly square cut this point lies one diameter away,
    // in the direction (sin(lean), -cos(lean)) from the throat.
    const angle = degrees * radians;
    const y = diameter * Math.sin(angle) / Math.cos(angle - lean);
    const z = (y * s - diameter) / c;
    const miss = Math.hypot(y - diameter * s, z + diameter * c);
    assert.ok(degrees !== axis && AutoMovieGeometryTolerance.withinRotation(tilt(degrees), tilt(axis)), JSON.stringify({ degrees, axis }));
    assert.ok(miss > 0 && AutoMovieGeometryTolerance.withinPosition({ x: 0, y, z }, { x: 0, y: diameter * s, z: -diameter * c }, diameter),
      JSON.stringify({ miss, diameter }));
    assert.ok(girth !== circumference && AutoMovieGeometryTolerance.withinSize(girth, circumference),
      JSON.stringify({ girth, circumference }));
  }
  assert.deepEqual(costs[0], costs[2]);
});

test("a steep rise into the skull cannot pull the final oblique tape off the neck", () => {
  // Both quadratics have the same tangent at the known minimum.
  // The wider trials see the skull and bias both vertices downwards.
  const probes: number[] = [];
  let best = Infinity;
  let direction = NaN;
  const tape = squareHumanNeckTape(([, y, z]) => {
    const turn = Math.atan2(z, y) * 180 / Math.PI;
    const d = turn - 28;
    const length = 406 + (d > 0 ? 1.15 : 0.25) * d * d;
    if (length < best) {
      direction = turn;
      best = length;
    }
    probes.push(turn);
    return length;
  }, 35);
  assert.ok(tape !== null && AutoMovieGeometryTolerance.withinSize(tape, 406));
  assert.ok(AutoMovieGeometryTolerance.withinRotation(tilt(direction), tilt(28)), JSON.stringify(probes));
  assert.ok(probes.slice(0, 7).every((turn) => !AutoMovieGeometryTolerance.withinRotation(tilt(turn), tilt(28))));
  assert.ok(probes.length <= 8);
});

/** A round column whose axis leans forward by an angle in degrees, and the tape through a point of its front. */
function tapeOf(degrees: number, radius: number): number {
  const lean: number = degrees * Math.PI / 180;
  const [c, s]: [number, number] = [AutoMovieGeometryMath.cos(lean), AutoMovieGeometryMath.sin(lean)];
  // Its sections are level, as those of a neck that stands on other bones, and so they are ellipses.
  const at = (place: number, turn: number): AutoMovieVector3Tuple => {
    const angle: number = turn * Math.PI / 180;
    return [radius * AutoMovieGeometryMath.cos(angle), 100 * place, 100 * place * s / c + radius / c * AutoMovieGeometryMath.sin(angle)];
  };
  const result = squareHumanNeckTape((normal) => tapeHumanPlane({ at }, { point: [0, 0, radius / c], normal }, 0.2, 0.08));
  assert.ok(result !== null);
  return result;
}

test("the girth of a neck is taken square to it, however it leans over the bones", (): void => {
  for (const lean of [0, 10, 18, 25, 32, 40]) {
    const girth: number = tapeOf(lean, 50);
    // Own: a quarter of a millimetre on 314, which is half of what a tailor's tape tells.
    assert.ok(Math.abs(girth - 100 * Math.PI) < 0.25, `${girth} at ${lean} degrees`);
  }
});

test("the neck tape stops at the hollow before the skull", (): void => {
  for (const limit of [0, 4, 16, 33]) {
    const girth = squareHumanNeckTape(([, y, z]) => {
      const degrees: number = AutoMovieGeometryMath.atan2(z, y) * 180 / Math.PI;
      assert.ok(degrees >= 0 && degrees <= limit + 1e-8);
      return 350 - degrees;
    }, limit);
    assert.ok(girth !== null);
    assert.ok(Math.abs(girth - (350 - limit)) < 1e-8);
  }
});


test("a repeated direction is cut once and three open sections do not define a parabola", (): void => {
  let count: number = 0;
  assert.equal(squareHumanNeckTape(() => { ++count; return null; }), null);
  assert.equal(count, 3);
  count = 0;
  assert.equal(squareHumanNeckTape(() => { ++count; return 300; }, 6), 300);
  assert.equal(count, 3);
});
