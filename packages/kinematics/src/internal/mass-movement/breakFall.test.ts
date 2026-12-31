import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { breakFall } from "./breakFall";

const G: number = 9.81;
const up = (y: number) => ({ x: 0, y, z: 0 });
const key = (second: number, height: number, rate: number) => ({ second, place: up(height), rate: up(rate) });

/** The accelerations at both ends of the cubic between two keys. */
function endsOf(from: ReturnType<typeof key>, to: ReturnType<typeof key>): readonly [number, number] {
  const length: number = to.second - from.second;
  const numbers: Float64Array = new Float64Array(4);
  AutoMovieGeometryCubicPieceOperations.writeCubicPiece(numbers, 0, length, from.place.y, from.rate.y, to.place.y, to.rate.y);
  return [AutoMovieGeometryCubicPieceOperations.cubicAcceleration(numbers, 0, 0), AutoMovieGeometryCubicPieceOperations.cubicAcceleration(numbers, 0, length)];
}

test.each([
  // From rest to rest one cubic would ask for 6 * 0.180997 / 0.09 = 12.07 m/s².
  ["down to rest", key(2, 1, 0), key(2.3, 1 - 0.180997, 0), true],
  ["up to rest", key(2, 1 - 0.180997, 0), key(2.3, 1, 0), false],
  ["down with both rates", key(0, 1, 0.2), key(0.3, 0.85, -0.1), true],
] as const)("a height that goes %s falls no faster than it may and meets both keys", (_, from, to, isFirst): void => {
  const most: number = (2 / 3) * G;
  assert.ok(Math.min(...endsOf(from, to)) < -most);
  const middle = breakFall(from, to, most, 8 * G);
  assert.ok(middle);
  assert.ok(from.second < middle.second && middle.second < to.second);
  // The falling piece has one acceleration, and the other one takes it over without a jump.
  const [falls, brakes] = isFirst ? [endsOf(from, middle), endsOf(middle, to)] : [endsOf(middle, to), endsOf(from, middle)];
  for (const one of [...falls, brakes[isFirst ? 0 : 1]])
    assert.ok(Math.abs(one! + most) < 1e-9, `${one} m/s2`);
  assert.ok(brakes[isFirst ? 1 : 0]! > 0);
});

test("a way that does not fit within the fall, one that would be braked too hard and one that a cubic goes well stay whole", (): void => {
  const [most, push]: readonly [number, number] = [(2 / 3) * G, 8 * G];
  // Rest to rest over 0.3 s no more than 6.54 * 0.09 / 2 = 0.2943 m fit.
  assert.equal(breakFall(key(0, 1, 0), key(0.3, 0.6, 0), most, push), null);
  assert.equal(breakFall(key(0, 1, 0), key(0.3, 1 - 0.294, 0), most, push), null);
  // One cubic asks for 6 * 0.09 / 0.09 = 6 m/s² here.
  assert.equal(breakFall(key(0, 1, 0), key(0.3, 0.91, 0), most, push), null);
});
