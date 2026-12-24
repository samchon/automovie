import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometrySingleRounding } from "./AutoMovieGeometrySingleRounding";

const { reach } = AutoMovieGeometrySingleRounding;

test("a scene and the same scene at another size are judged alike", () => {
  const place: number[] = [0.3, -1.7, 0.9];
  for (const size of [2 ** -20, 2 ** 20])
    assert.equal(reach(...place.map((value) => value * size)), size * reach(...place));
});

test("only the farthest coordinate counts, on either side of the origin", () => {
  assert.equal(reach(0.1, -4, 2), reach(4));
  assert.equal(reach(-4), reach(4));
  assert.equal(reach(0, 0, 0), 0);
});

test("a point carried through sixteen turns in single precision stays within the reach", () => {
  for (const degrees of [1, 37, 90, 211]) {
    const angle: number = degrees * Math.PI / 180;
    const [c, s] = [Math.fround(Math.cos(angle)), Math.fround(Math.sin(angle))];
    let [x, y]: [number, number] = [Math.fround(1.3), Math.fround(-0.4)];
    const size: number = Math.hypot(x, y);
    const start: number = Math.atan2(y, x);
    for (let k: number = 0; k < 16; ++k)
      [x, y] = [
        Math.fround(Math.fround(c * x) - Math.fround(s * y)),
        Math.fround(Math.fround(s * x) + Math.fround(c * y)),
      ];
    const end: number = start + 16 * angle;
    assert.ok(Math.abs(x - size * Math.cos(end)) <= reach(size));
    assert.ok(Math.abs(y - size * Math.sin(end)) <= reach(size));
  }
});
