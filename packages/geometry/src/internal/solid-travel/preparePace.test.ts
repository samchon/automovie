import type { IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { asinBinary64, hypotBinary64, powBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { normalize } from "../rotation/quaternion";
import { preparePace } from "./preparePace";

const paceOf = (a: IAutoMovieQuaternion, b: IAutoMovieQuaternion) => {
  const stop = (time: number, rotation: IAutoMovieQuaternion) => ({ time, position: { x: 0, y: 0, z: 0 }, rotation });
  return preparePace(stop(0, a), stop(1, b));
};

test("the speed of a turn is a bound, and hardly more than the turn", () => {
  const still: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  assert.equal(paceOf(still, still).angularSpeed, 0);
  assert.equal(paceOf(still, { x: -0, y: -0, z: -0, w: -1 }).angularSpeed, 0);
  for (let i: number = 1; i <= 64; ++i) {
    const start: IAutoMovieQuaternion = normalize({ x: sinBinary64(i), y: sinBinary64(2 * i), z: sinBinary64(3 * i), w: sinBinary64(5 * i) });
    // Turns from two radians down to a few places of the last digit.
    const size: number = powBinary64(0.5, (i % 16) * 3);
    const end: IAutoMovieQuaternion = normalize({
      x: start.x + size * sinBinary64(7 * i), y: start.y + size * sinBinary64(11 * i),
      z: start.z + size * sinBinary64(13 * i), w: start.w + size * sinBinary64(17 * i),
    });
    const chord = (sign: number): number =>
      hypotBinary64(start.x - sign * end.x, start.y - sign * end.y, start.z - sign * end.z, start.w - sign * end.w);
    const angle: number = 4 * asinBinary64(Math.min(chord(1), chord(-1)) / 2);
    const { angularSpeed } = paceOf(start, end);
    assert.ok(angularSpeed >= angle * (1 - 1e-12) && angularSpeed <= angle + 3e-14 + angle * 1e-12, `${i}: ${angularSpeed} of ${angle}`);
  }
  // One place of the last digit is kept by the chord, where the rounded product of both stops can be no turn at all.
  const { angularSpeed } = paceOf({ x: 0.5, y: 0.5, z: 0.5, w: 0.5 }, { x: 0.5, y: 0.5, z: 0.5, w: 0.5 + Number.EPSILON / 2 });
  assert.ok(angularSpeed > Number.EPSILON / 2 && angularSpeed < 8 * Number.EPSILON);
});

test("a pace tells its rotation vector in the common frame, and none next to half a turn", () => {
  const quarter: IAutoMovieQuaternion = normalize({ x: 0, y: 0, z: 1, w: 1 });
  // A turn about y that follows one about z. In the axes of the body it is about x.
  const { vector } = paceOf(quarter, normalize({ x: 0.5, y: 0.5, z: 0.5, w: 0.5 }));
  assert.ok(vector);
  assert.ok(Math.abs(vector[0]!) < 1e-15 && Math.abs(vector[1]! - Math.PI / 2) < 1e-15 && Math.abs(vector[2]!) < 1e-15, String(vector));
  assert.equal(paceOf({ x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: 0, z: 1, w: 0 }).vector, null);
});
