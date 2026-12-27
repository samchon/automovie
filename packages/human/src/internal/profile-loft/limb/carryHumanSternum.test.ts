import { AutoMovieGeometryMath as M } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { carryHumanSternum } from "./carryHumanSternum";

const breast = { place: 2, half: 35, fold: 0.25, upper: 0.5 };

function draw(first: number, peak: number) {
  const depth = (i: number) => i === 0 ? 100 : i === 1 ? first : i <= 12
    ? 100 - i : i <= 30 ? 88 + (peak - 88) * (i - 12) / 18 : peak * (90 - i) / 60;
  const take = carryHumanSternum({
    middle: () => [0, 0],
    radius: (_, turn) => depth(90 - turn) / M.sin(turn * Math.PI / 180),
  }, breast, []);
  return (angle: number, place = 2) => take?.(place, 90 - angle) ?? 0;
}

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
