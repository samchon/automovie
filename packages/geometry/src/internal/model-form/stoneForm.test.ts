import type { IAutoMovieModelShapeStone, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { stoneForm } from "./stoneForm";

const SEEDS = ["0000000000000001", "1234567890abcdef", "ffffffffffffffff"] as const;

function corners(shape: Omit<IAutoMovieModelShapeStone, "type">): readonly IAutoMovieVector3[] {
  return stoneForm({ type: "stone", ...shape }, assert.fail).cell!.points;
}

function extent(points: readonly IAutoMovieVector3[], axis: "x" | "y" | "z"): readonly [low: number, high: number] {
  const values: number[] = points.map((point) => point[axis]);
  return [Math.min(...values), Math.max(...values)];
}

const near = (value: number, expected: number): void =>
  assert.ok(Math.abs(value - expected) <= 1e-12, `${value} against ${expected}`);

test("a stone keeps each stated extent, whatever its seed and its corners", () => {
  for (const seed of SEEDS) for (const count of [undefined, 4, 7, 40, 300]) {
    const points = corners({ seed, diameter: 0.6, height: 0.05, breadth: 0.9, corners: count });
    for (const [axis, low, high] of [["x", -0.3, 0.3], ["y", 0, 0.05], ["z", -0.45, 0.45]] as const) {
      const [least, most] = extent(points, axis);
      near(least, low);
      near(most, high);
    }
    // It rests on a face and not on an edge or a corner.
    assert.ok(points.filter(({ y }) => y === 0).length >= 3, `${seed} ${count}`);
  }
});

test("without a breadth the diameter is the greatest level extent", () => {
  for (const seed of SEEDS) for (const count of [undefined, 5, 60]) {
    const points = corners({ seed, diameter: 2, corners: count });
    near(extent(points, "x")[1] - extent(points, "x")[0], 2);
    for (const a of points) for (const b of points)
      assert.ok(Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2) <= 2 + 1e-12);
  }
});

test("more corners bring a stone nearer to the ball that its base cuts", () => {
  // A ball of radius 1 whose lowest share of the height 2 is cut off. The cut lies below
  // the middle, so its greatest level extent is that of the ball.
  const depth: number = 1 - 1 / Math.sqrt(5);
  const ball: number = 4 / 3 * Math.PI - Math.PI * depth * depth * (3 - depth) / 3;
  const missing = (count: number): number =>
    1 - stoneForm({ type: "stone", seed: SEEDS[1], diameter: 2, corners: count }, assert.fail).volume / ball;
  assert.ok(missing(12) > missing(60) && missing(60) > missing(600));
  assert.ok(Math.abs(missing(600)) < 0.02, String(missing(600)));
});

test("a seed moves the corners and a size does not", () => {
  const [first, second] = [SEEDS[0], SEEDS[1]].map((seed) => corners({ seed, diameter: 1, corners: 20 }));
  assert.notDeepEqual(first, second);
  assert.deepEqual(corners({ seed: SEEDS[0], diameter: 1, corners: 20 }), first);
  // A power of two scales without rounding.
  assert.deepEqual(corners({ seed: SEEDS[0], diameter: 4, corners: 20 }),
    first!.map(({ x, y, z }) => ({ x: 4 * x, y: 4 * y, z: 4 * z })));
});

test("a stone that states no corners has eleven", () => {
  for (const seed of SEEDS) assert.equal(corners({ seed, diameter: 1 }).length, 11);
});

test("a stone without its unusable statements is built, and each of them is named", () => {
  const seed: string = SEEDS[0];
  for (const [wrong, drawn] of [
    [{ height: 0 }, {}], [{ breadth: -1 }, {}], [{ corners: 3 }, { corners: 4 }], [{ corners: 9.6 }, { corners: 10 }],
    [{ height: -2, breadth: 0, corners: 1 }, { corners: 4 }],
  ] as const) {
    const told: string[] = [];
    const form = stoneForm({ type: "stone", seed, diameter: 1, ...wrong }, (field) => told.push(field));
    assert.deepEqual(told, Object.keys(wrong));
    assert.deepEqual(form.cell!.points, corners({ seed, diameter: 1, ...drawn }));
  }
  const told: string[] = [];
  const form = stoneForm({ type: "stone", seed: "boulder", diameter: 1 }, (field) => told.push(field));
  assert.deepEqual(told, ["seed"]);
  assert.equal(form.cell!.points.length, 11);
  assert.throws(() => corners({ seed, diameter: 0 }), RangeError);
});
