import assert from "node:assert/strict";
import { test } from "vitest";

import { spaceHumanHair } from "./spaceHumanHair";

/** A hair that turns a quarter over 20 mm of its length and then falls 160 mm. */
function hair(points: number): Float64Array {
  const turn: number = 0.02;
  const radius: number = turn / (Math.PI / 2);
  return Float64Array.from({ length: 3 * points }, (_: unknown, i: number): number => {
    const s: number = Math.floor(i / 3) / (points - 1) * 0.18;
    const angle: number = Math.min(s, turn) / radius;
    return [radius * Math.sin(angle), radius * (Math.cos(angle) - 1) - Math.max(0, s - turn), 0][i % 3]!;
  });
}

/** Sharpest corner of a hair, radians. */
function corner(points: Float64Array): number {
  let worst: number = 0;
  for (let at: number = 3; at < points.length - 3; at += 3) {
    const a: number = Math.atan2(points[at + 1]! - points[at - 2]!, points[at]! - points[at - 3]!);
    const b: number = Math.atan2(points[at + 4]! - points[at + 1]!, points[at + 3]! - points[at]!);
    worst = Math.max(worst, Math.abs(b - a));
  }
  return worst;
}

test("points gather at a bend, which rounds it, and both ends stay", (): void => {
  const own: Float64Array = hair(24);
  const points: Float64Array = own.slice();
  const places: Float64Array = spaceHumanHair(points);
  assert.ok(corner(points) < 0.6 * corner(own), `${corner(points)} of ${corner(own)}`);
  assert.deepEqual([...points.slice(0, 3)], [...own.slice(0, 3)]);
  assert.deepEqual([...points.slice(-3)], [...own.slice(-3)]);
  assert.equal(places[0], 0);
  assert.equal(places[23], 23);
  for (let k: number = 1; k < 24; ++k) {
    assert.ok(places[k]! > places[k - 1]!);
    // Half of the points stay even, so no stretch passes two steps.
    assert.ok(places[k]! - places[k - 1]! < 2 + 1e-9);
  }
});

test("a straight hair keeps its points, and so does one without length", (): void => {
  const straight: Float64Array = Float64Array.from({ length: 30 }, (_: unknown, i: number): number => i % 3 === 1 ? -0.01 * Math.floor(i / 3) : 0);
  for (const own of [straight, new Float64Array(30)]) {
    const points: Float64Array = own.slice();
    spaceHumanHair(points);
    for (let i: number = 0; i < 30; ++i) assert.ok(Math.abs(points[i]! - own[i]!) < 1e-12);
  }
});
