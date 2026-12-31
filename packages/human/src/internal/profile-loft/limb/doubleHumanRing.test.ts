import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { doubleHumanRing } from "./doubleHumanRing";

/** A round of 80 mm that a straight wall cuts. */
const cutAt = (wall: number) => (turn: number): readonly [number, number] => {
  const [cos, sin] = [AutoMovieGeometryMath.cos(turn), AutoMovieGeometryMath.sin(turn)];
  const way: number = cos > 0 ? Math.min(80, wall / cos) : 80;
  return [way * cos, way * sin];
};

test("the points between those of a round lie on it and are not read", (): void => {
  const at = cutAt(Infinity);
  const round = Array.from({ length: 84 }, (_, i) => at(i * Math.PI / 42));
  const ring = doubleHumanRing(round, () => assert.fail("read"));
  assert.equal(ring.length, 168);
  round.forEach((point, i) => assert.deepEqual(ring[2 * i], point));
  // The error of the cubic is 3 / 128 * r * a^4. A chord would pass the round by 0.056.
  const least: number = 3 / 128 * 80 * AutoMovieGeometryMath.pow(Math.PI / 42, 4);
  for (const [x, z] of ring) assert.ok(Math.abs(AutoMovieGeometryMath.hypot(x, z) - 80) < 1.1 * least, `${AutoMovieGeometryMath.hypot(x, z)}`);
});

test("beside a corner the outline itself is read, and nowhere else", (): void => {
  const at = cutAt(60);
  const read: number[] = [];
  const ring = doubleHumanRing(Array.from({ length: 84 }, (_, i) => at(i * Math.PI / 42)), (index) => {
    read.push(index);
    return at(index * Math.PI / 84);
  });
  for (const [i, [x, z]] of ring.entries()) {
    const [left, ahead] = at(i * Math.PI / 84);
    assert.ok(AutoMovieGeometryMath.hypot(x - left, z - ahead) < 0.02, `${i}: ${x}, ${z} for ${left}, ${ahead}`);
  }
  // The wall ends at 41 degrees on either side.
  assert.ok(read.length > 0 && read.length <= 8, read.join());
});
