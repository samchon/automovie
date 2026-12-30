import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { fitTurning } from "./fitTurning";

/** What the angular momentum grows by each second, and what two solves of one pose disagree by. */
const [GROWTH, APART]: readonly [number, number] = [0.2, 0.001];

describe("The angular momentum of bodies whose pose was solved at two neighbouring seconds", (): void => {
  test("two solves of one second leave no moment between them", (): void => {
    const [first, second] = [0.4, 0.4 + 5e-14];
    const curve: IAutoMovieStagedCurve = fitStep(first, second);
    for (const [time, side] of [[first, "left"], [first, "right"], [second, "left"], [second, "right"]] as const) {
      const { value, rate } = readX(curve, time, side);
      assert.ok(Math.abs(rate - GROWTH) <= 1e-9, `a moment of ${rate} N m at ${time} s from the ${side}`);
      assert.ok(Math.abs(value - GROWTH * time) <= APART + 1e-9, `${value} at ${time} s`);
    }
    // Behind both, the later solve counts.
    assert.ok(Math.abs(readX(curve, 0.7, "right").value - (GROWTH * 0.7 + APART)) <= 1e-9);
    assert.deepEqual([curve.times[0], curve.times.at(-1)], [0, 1]);
  });

  test("a blow at one second stays a jump", (): void => {
    const [first, second] = [0.4, 0.4 + 5e-14];
    const curve: IAutoMovieStagedCurve = fitStep(first, second, 2);
    assert.ok(Math.abs(readX(curve, first, "left").value - GROWTH * 0.4) <= 1e-9);
    assert.ok(Math.abs(readX(curve, second, "right").value - (GROWTH * 0.4 + 2)) <= 1e-9);
  });

  test("a neighbouring bend never samples the discarded side of a blow", (): void => {
    const at = 6;
    const step = 1 / (1 << 30);
    const zero = { x: 0, y: 0, z: 0 };
    for (const end of [false, true]) {
      // One step is indistinguishable at 6 s, two are distinct. The
      // final cluster is represented by its last second, all others by their first.
      const jump = end ? at : at + step;
      const seconds = end ? [at - 2 * step, at, at + step] : [0, at, at + step, at + 2 * step, 7];
      const fitted = fitTurning(seconds, (second, side) => {
        const after = second > jump || (second === jump && side === "right");
        return {
          success: true,
          value: { mass: 1, centre: zero, velocity: zero, turning: { ...zero, x: after ? 1 : 0 } },
        };
      }, 9.81, 0.001, ({ reason }) => assert.fail(reason), 0.001);
      assert.ok(fitted.success);
      assert.deepEqual([...fitted.value.times], end ? [at - 2 * step, at + step] : [0, at, at + 2 * step, 7]);
      for (const time of fitted.value.times) {
        for (const side of ["left", "right"] as const) {
          if (side === "left" ? time === seconds[0] : time === seconds.at(-1)) continue;
          const { value, rate } = readX(fitted.value, time, side);
          assert.equal(value, !end && (time > at || (time === at && side === "right")) ? 1 : 0);
          assert.equal(rate, 0);
        }
      }
    }
  });

  test("the same change within a millisecond is a moment", (): void => {
    const curve: IAutoMovieStagedCurve = fitStep(0.4, 0.401);
    assert.ok(Math.abs(readX(curve, 0.4005, "right").rate - (GROWTH + 1)) <= 1e-6);
  });

  test("two solves beside the begin and the end leave both where they are", (): void => {
    for (const [first, second] of [[0, 5e-15], [1 - 5e-15, 1]] as const) {
      const curve: IAutoMovieStagedCurve = fitStep(first, second);
      assert.deepEqual([curve.times[0], curve.times.at(-1)], [0, 1]);
      for (const [time, side] of [[0, "right"], [0.5, "right"], [1, "left"]] as const)
        assert.ok(Math.abs(readX(curve, time, side).rate - GROWTH) <= 1e-9, `${first} to ${second} s, read at ${time} s`);
    }
  });
});

test("a turning that swings is read once at each second, and its rate shifts no load by more than asked", (): void => {
  const [swing, turns, load]: readonly [number, number, number] = [0.2, 2 * Math.PI, 10 * 9.81 * 0.001];
  const [x, y, z]: readonly [number, number, number] = [0, 0, 0];
  const seconds: number[] = [];
  const fitted = fitTurning(
    [0, 1],
    (time) => {
      seconds.push(time);
      return { success: true, value: { mass: 10, centre: { x, y, z }, velocity: { x, y, z }, turning: { x: swing * AutoMovieGeometryMath.sin(turns * time), y, z } } };
    },
    9.81, 0.001, ({ reason }) => assert.fail(reason),
  );
  assert.ok(fitted.success);
  const pieces: number = fitted.value.times.length - 1;
  assert.ok(pieces > 1, `${pieces}`);
  assert.equal(seconds.length, 6 * pieces + 1);
  assert.equal(new Set(seconds.map((second) => second.toFixed(12))).size, seconds.length);
  for (let step: number = 1; step < 400; ++step) {
    const missed: number = readX(fitted.value, step / 400, "right").rate - swing * turns * AutoMovieGeometryMath.cos(turns * step / 400);
    assert.ok(Math.abs(missed) <= load, `${missed} N m at ${step / 400} s`);
  }
});

/** An angular momentum about X that grows evenly and by a little more between two seconds. */
function fitStep(first: number, second: number, apart: number = APART): IAutoMovieStagedCurve {
  const { x, y, z } = { x: 0, y: 0, z: 0 };
  const fitted = fitTurning(
    [...new Set([0, first, second, 1])],
    (time) => ({
      success: true,
      value: {
        mass: 10, centre: { x, y, z }, velocity: { x, y, z },
        turning: { x: GROWTH * time + apart * Math.min(1, Math.max(0, (time - first) / (second - first))), y, z },
      },
    }),
    9.81, 0.001, ({ reason }) => assert.fail(reason), 0.001,
  );
  assert.ok(fitted.success);
  return fitted.value;
}

function readX(curve: IAutoMovieStagedCurve, time: number, side: AutoMovieCompilerSide): { readonly value: number; readonly rate: number } {
  const [value, rate]: readonly [Float64Array, Float64Array] = [new Float64Array(3), new Float64Array(3)];
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, time, side, value, rate);
  return { value: value[0]!, rate: rate[0]! };
}

test("translation leaves the torque about the centre unchanged under gravity", (): void => {
  // H = t⁴. The moment is 4t³, even on a carriage accelerating across the ground.
  for (const [fall, acceleration] of [[10, 0], [10, 160], [0, 10]] as const) {
    let reads = 0;
    const fitted = fitTurning(
      [0, 1],
      (second) => {
        ++reads;
        const speed = acceleration * second;
        const square = second * second;
        return {
          success: true,
          value: {
            mass: 1,
            centre: { x: speed * second / 2, y: 1, z: 0 },
            velocity: { x: speed, y: 0, z: 0 },
            turning: { x: 0, y: square * square, z: 0 },
          },
        };
      },
      fall, 0.001, ({ reason }) => assert.fail(reason),
    );
    assert.ok(fitted.success);
    const { times } = fitted.value;
    assert.equal(reads, 6 * (times.length - 1) + 1);
    const value = new Float64Array(3);
    const rate = new Float64Array(3);
    for (const second of times)
      for (const side of ["left", "right"] as const) {
        if (side === "left" ? second === 0 : second === 1) continue;
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(fitted.value, second, side, value, rate);
        assert.ok(Math.abs(rate[1]! - 4 * second * second * second) <= 0.01);
      }
  }
});

test.each([-1, 1])("a constant torque of sign %i survives rounded thirds far from the clock origin", (sign) => {
  const start = 1048576;
  const end = start + 1 / 1024;
  const zero = { x: 0, y: 0, z: 0 };
  const torque = sign * 16384;
  const fitted = fitTurning([start, end], (second) => ({
    success: true,
    value: {
      mass: 1, centre: zero, velocity: zero,
      turning: { x: 8 + torque * (second - start), y: 17, z: 0 },
    },
  }), 9.81, 1e-5, ({ reason }) => assert.fail(reason), 0.001);
  assert.ok(fitted.success);
  assert.deepEqual(Array.from(fitted.value.times), [start, end]);
  for (const t of [end, start, (start + end) / 2])
    assert.equal(readX(fitted.value, t, t === end ? "left" : "right").rate, torque);
});

test("a smooth short turn refines until its torque fits even below the clock tolerance", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const start = 0.859;
  const length = 1 / 1024;
  const fitted = fitTurning([start, start + length], (second) => {
    const u = (second - start) / length;
    return {
      success: true,
      value: {
        mass: 1, centre: zero, velocity: zero,
        turning: { x: 0.3 * u * u * u * u, y: 3.1, z: 0 },
      },
    };
  }, 9.81, 0.001, ({ reason }) => assert.fail(reason), 0.001);
  assert.ok(fitted.success);
  const values = new Float64Array(3);
  const rates = new Float64Array(3);
  for (let i = 0; i <= 256; ++i) {
    const u = i / 256;
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      fitted.value, start + u * length, i === 256 ? "left" : "right", values, rates,
    );
    assert.ok(Math.abs(rates[0]! - 1.2 * u * u * u / length) <= 9.81 * 0.001);
    assert.equal(rates[1], 0);
  }
});

test("an unresolved angular momentum jump on a short span still reports its time", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const findings: string[] = [];
  const result = fitTurning([0, 0.0008], (second) => ({
    success: true,
    value: { mass: 1, centre: zero, velocity: zero, turning: { ...zero, x: second < 0.0004 ? 0 : 1 } },
  }), 9.81, 0.001, ({ kind }) => { findings.push(kind); }, 0.001);
  assert.ok(result.success);
  assert.deepEqual(findings, ["undecided"]);
});

test("six turns between bends exert the same torque as the subdivided motion", (): void => {
  for (const count of [1, 7, 13]) {
    const zero = { x: 0, y: 0, z: 0 };
    const omega = 12 * Math.PI;
    const curve = fitTurning(
      Array.from({ length: count + 1 }, (_, i) => i / count),
      (second) => ({
        success: true,
        value: {
          mass: 10, centre: zero, velocity: zero,
          turning: { x: 0.2 * AutoMovieGeometryMath.cos(omega * second), y: 0.2 * AutoMovieGeometryMath.sin(omega * second), z: 1 },
        },
      }),
      9.81, 0.001, ({ reason }) => assert.fail(reason),
    );
    assert.ok(curve.success);
    const value = new Float64Array(3);
    const rate = new Float64Array(3);
    for (let i = 0; i <= 400; ++i) {
      const second = i / 400;
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve.value, second, i === 400 ? "left" : "right", value, rate);
      assert.ok(AutoMovieGeometryMath.hypot(
        rate[0]! + 0.2 * omega * AutoMovieGeometryMath.sin(omega * second),
        rate[1]! - 0.2 * omega * AutoMovieGeometryMath.cos(omega * second),
        rate[2]!,
      ) <= 10 * 9.81 * 0.001);
    }
  }
});
