import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { fitMotion } from "./fitMotion";

/** Seconds of a windup and the turning speed that it gains, radians per second. */
const [LENGTH, SPEED]: readonly [number, number] = [0.2, 0.35];
const [DEGREE, TOLERANCE]: readonly [number, number] = [Math.PI / 180, 0.1];

/** Angle about the upright and its first two changes, where a turn sets in at rest and reaches its speed without an acceleration. */
function turnAt(second: number): readonly [angle: number, rate: number, change: number] {
  const u: number = second / LENGTH;
  return [
    SPEED * LENGTH * u * u * u * (-4 + 7 * u - 3 * u * u),
    SPEED * u * u * (-12 + 28 * u - 15 * u * u),
    (SPEED / LENGTH) * u * (-24 + 84 * u - 60 * u * u),
  ];
}

function fit(turning?: number): { readonly attitude: IAutoMovieStagedCurve; readonly reads: number } {
  let reads: number = 0;
  const fitted = fitMotion({
    interval: { start: 0, end: LENGTH }, bends: [0, LENGTH], name: "The root", tell: () => assert.fail("a finding"),
    tolerance: { distance: 0.001, angle: TOLERANCE, time: 0.001 },
    read: (second) => {
      ++reads;
      const [angle, rate]: readonly number[] = turnAt(second);
      const [sin, cos] = [AutoMovieGeometryMath.sin(angle! / 2), AutoMovieGeometryMath.cos(angle! / 2)];
      return { success: true, value: {
        place: { values: new Float64Array(3), rates: new Float64Array(3) },
        attitude: { values: Float64Array.of(0, sin, 0, cos), rates: Float64Array.of(0, (cos * rate!) / 2, 0, (-sin * rate!) / 2) },
      } };
    },
    ...(turning !== undefined && { turning }),
  });
  assert.ok(fitted.success);
  return { attitude: fitted.value.attitude, reads };
}

/** Greatest error of the turning acceleration at both ends of all pieces, degrees per second squared. */
function worstOf({ times, coefficients }: IAutoMovieStagedCurve): number {
  let worst: number = 0;
  for (let piece: number = 0; piece < times.length - 1; ++piece)
    for (const second of [times[piece]!, times[piece + 1]!]) {
      const [angle, rate, change]: readonly number[] = turnAt(second);
      const wanted: number = (AutoMovieGeometryMath.cos(angle! / 2) * change!) / 2 - (AutoMovieGeometryMath.sin(angle! / 2) * rate! * rate!) / 4;
      worst = Math.max(worst, Math.abs(2 * (Cubic.cubicAcceleration(coefficients, 16 * piece + 4, second - times[piece]!) - wanted)));
    }
  return worst / DEGREE;
}

test("a turn is written with its acceleration where a load depends on it, and with fewer readings where none does", (): void => {
  const [plain, bound]: readonly ReturnType<typeof fit>[] = [fit(), fit(10)];
  // The angle alone lets one cubic pass that turns the wrong way at the edge.
  assert.ok(worstOf(plain!.attitude) > 30, `${worstOf(plain!.attitude)} deg/s2`);
  assert.ok(worstOf(bound!.attitude) <= 10, `${worstOf(bound!.attitude)} deg/s2`);
  assert.ok(plain!.reads < bound!.reads && bound!.reads < 100, `${plain!.reads} and ${bound!.reads} readings`);
  for (const { attitude } of [plain!, bound!])
    for (let index: number = 0; index <= 40; ++index) {
      const second: number = (LENGTH * index) / 40;
      const values: Float64Array = new Float64Array(4);
      Cubic.readStagedCurve(attitude, second, "left", values);
      assert.ok(Math.abs(2 * AutoMovieGeometryMath.asin(values[1]!) - turnAt(second)[0]) <= TOLERANCE * DEGREE);
    }
});

test("fitMotion reduces pieces and reads at the 0.5 deg rotation / 0.5% local extent policy while honoring tighter limits", (): void => {
  const extent = 1.0;
  const worldOffset = [250, -400, 750] as const;
  const runAt = (angleDeg: number, posTol: number) => {
    let reads = 0;
    const fitted = fitMotion({
      interval: { start: 0, end: 1 },
      bends: [0, 1],
      name: "Policy motion",
      tell: () => assert.fail("unexpected finding"),
      tolerance: { distance: posTol, angle: angleDeg, time: 0.001 },
      read: (second) => {
        ++reads;
        const a = 2 * Math.PI * second;
        const c = AutoMovieGeometryMath.cos(a);
        const s = AutoMovieGeometryMath.sin(a);
        const theta = 1.5 * Math.PI * second;
        const half = theta / 2;
        const hs = AutoMovieGeometryMath.sin(half);
        const hc = AutoMovieGeometryMath.cos(half);
        const omega = 1.5 * Math.PI;
        return {
          success: true,
          value: {
            place: {
              values: Float64Array.of(worldOffset[0] + extent * c, worldOffset[1] + extent * s, worldOffset[2]),
              rates: Float64Array.of(-2 * Math.PI * extent * s, 2 * Math.PI * extent * c, 0),
            },
            attitude: {
              values: Float64Array.of(0, hs, 0, hc),
              rates: Float64Array.of(0, (hc * omega) / 2, 0, (-hs * omega) / 2),
            },
          },
        };
      },
    });
    assert.ok(fitted.success);
    const pos = new Float64Array(3);
    const quat = new Float64Array(4);
    let maxPosErr = 0;
    let maxAngleDeg = 0;
    for (let i = 0; i <= 257; ++i) {
      const t = i / 257;
      Cubic.readStagedCurve(fitted.value.place, t, "right", pos);
      Cubic.readStagedCurve(fitted.value.attitude, t, "right", quat);
      const a = 2 * Math.PI * t;
      const dx = pos[0]! - (worldOffset[0] + extent * AutoMovieGeometryMath.cos(a));
      const dy = pos[1]! - (worldOffset[1] + extent * AutoMovieGeometryMath.sin(a));
      const dz = pos[2]! - worldOffset[2];
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist > maxPosErr) maxPosErr = dist;
      const half = (1.5 * Math.PI * t) / 2;
      const qn = AutoMovieGeometryMath.hypot(quat[0]!, quat[1]!, quat[2]!, quat[3]!);
      const dot = Math.abs((quat[1]! * AutoMovieGeometryMath.sin(half) + quat[3]! * AutoMovieGeometryMath.cos(half)) / qn);
      const angDeg = (2 * AutoMovieGeometryMath.acos(Math.min(1, dot)) * 180) / Math.PI;
      if (angDeg > maxAngleDeg) maxAngleDeg = angDeg;
    }
    return {
      reads,
      placePieces: fitted.value.place.times.length - 1,
      attPieces: fitted.value.attitude.times.length - 1,
      maxPosErr,
      maxAngleDeg,
    };
  };

  // Policy limits: 0.5 deg shortest orientation error, 0.5% of local extent (0.005 m / sqrt(3) per axis).
  const policy = runAt(0.5, (0.005 * extent) / Math.sqrt(3));
  const strict = runAt(0.1, 0.001 / Math.sqrt(3));
  assert.ok(policy.maxAngleDeg > 0 && policy.maxAngleDeg <= 0.5, `angle ${policy.maxAngleDeg}`);
  assert.ok(policy.maxPosErr > 0 && policy.maxPosErr <= 0.005 * extent, `pos ${policy.maxPosErr}`);
  assert.ok(strict.maxAngleDeg <= 0.1 && strict.maxPosErr <= 0.001);
  assert.ok(
    policy.reads < strict.reads && policy.placePieces < strict.placePieces && policy.attPieces < strict.attPieces,
    `expected policy (${JSON.stringify(policy)}) to use less work than strict (${JSON.stringify(strict)})`,
  );
});
