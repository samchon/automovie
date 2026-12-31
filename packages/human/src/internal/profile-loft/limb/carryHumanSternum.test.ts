import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { carryHumanSternum } from "./carryHumanSternum";

const breast = { place: 2, half: 35, fold: 0.25, upper: 0.5 };

function draw(first: number, peak: number) {
  const depth = (i: number) => i === 0 ? 100 : i === 1 ? first : i <= 12
    ? 100 - i : i <= 30 ? 88 + (peak - 88) * (i - 12) / 18 : peak * (90 - i) / 60;
  const take = carryHumanSternum({
    middle: () => [0, 0],
    radius: (_, turn) => depth(90 - turn) / AutoMovieGeometryMath.sin(turn * Math.PI / 180),
  }, breast, []);
  return (angle: number, place = 2) => take?.(place, 90 - angle) ?? 0;
}

test("the two sides of the sternum use the existing tape bearings, including a section with no higher support", () => {
  const work = [2, 4].map((count) => {
    let rays = 0;
    // The binary64 trigonometric reducers take the absolute value of
    // each argument. Prepare the input radii before counting reductions.
    const sine = Array.from({ length: 91 }, (_, i) => AutoMovieGeometryMath.sin(i * Math.PI / 180));
    const radians = new Set(Array.from({ length: 89 }, (_, i) => (i + 1) * Math.PI / 180));
    const magnitude = vi.spyOn(Math, "abs");
    try {
      for (let trial = 0; trial < count; ++trial) {
        const supported = trial % 2 === 0;
        const take = carryHumanSternum({
          middle: () => [0, 0],
          radius: (_, turn) => {
            ++rays;
            const depth = turn === 90 ? 100 : turn === 89 ? 80 : turn === 88 && supported ? 120 : 50;
            return depth / sine[turn]!;
          },
        }, breast, []);
        if (!supported) {
          assert.equal(take, undefined);
          continue;
        }
        assert.ok(take);
        // An 80 mm valley before a 120 mm crest gives full relief, 100 − 80² / 100.
        assert.ok(Math.abs(take(2, 90) - 36) < 1e-9);
        assert.ok(Math.abs(take(2.25, 90) - 18) < 1e-9);
        assert.equal(take(2, 88), take(2, 92));
        assert.equal(take(2.5, 90), 0);
      }
      return [rays, magnitude.mock.calls.filter(([angle]) => radians.has(angle)).length];
    } finally {
      magnitude.mockRestore();
    }
  });
  assert.deepEqual(work, [[180, 0], [360, 0]]);
});

test("crossing the height of either medial ray moves the sternum continuously", () => {
  const step = 1e-5;
  for (const pair of [
    [draw(99, 100 - step), draw(99, 100 + step)],
    [draw(100 - step, 104), draw(100 + step, 104)],
  ] as const) for (let i = 0; i <= 30; i += 0.25)
    assert.ok(Math.abs(pair[0](i) - pair[1](i)) < 0.001);
  const full = draw(99, 104);
  assert.ok(full(0) > 12);
  assert.equal(full(30), 0);
  assert.equal(full(0, 1.75), 0);
  assert.equal(full(0, 2.5), 0);
  for (let i = 0; i <= 30; ++i) assert.equal(full(i), full(-i));
});
