import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert";
import { test } from "vitest";

import type { IHumanLidPoint } from "./IHumanLidPoint";
import { prepareHumanLidSeam } from "./prepareHumanLidSeam";

/** A resting sample, one clearance off a globe of twelve millimetres. */
function sample(x: number, y: number, z: number): IHumanLidPoint {
  const scale: number = 0.0125 / Math.hypot(x, y, z);
  const rest: AutoMovieVector3Tuple = [scale * x, scale * y, scale * z];
  return {
    rest, gap: 0.0005,
    latitude: Math.atan2(rest[2], Math.hypot(rest[0], rest[1])), elevation: Math.atan2(rest[1], rest[0]),
    spread: 0, turn: 0, roll: 0, lift: 0,
  };
}

/** Where a sample lies once its lid has closed. */
function closed({ latitude, spread, elevation, turn, gap, lift }: IHumanLidPoint): AutoMovieVector3Tuple {
  const radius: number = 0.012 + gap + lift;
  const [a, b]: number[] = [latitude + spread, elevation + turn];
  return [radius * Math.cos(a!) * Math.cos(b!), radius * Math.cos(a!) * Math.sin(b!), radius * Math.sin(a!)];
}

function distance(p: AutoMovieVector3Tuple, q: AutoMovieVector3Tuple): number {
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

test("neighbours stay together where the lower margin passes the eye's lateral axis", () => {
  // The lower margin crosses above and below the axis, x = y = 0, between its
  // second and third points. The upper margin stays in front of it.
  const points: Map<number, IHumanLidPoint> = new Map([
    [0, sample(0.35, 0.1, -1)],
    [1, sample(0.5, 0.12, -1)], [2, sample(0.7, 0.12, -1)], [3, sample(0.9, 0.1, -1)],
    [4, sample(1, -0.5, 1)],
    [5, sample(0.02, 0.06, -1)], [6, sample(0.03, -0.06, -1)], [7, sample(0.2, -0.3, -1)],
  ]);
  const matched: Map<number, number> = new Map();
  prepareHumanLidSeam([[0, 1, 2, 3, 4], [0, 5, 6, 7, 4]], points, 1, matched, [], new Map());

  // The upper lid travels the whole opening, onto the resting lower margin.
  assert.ok(matched.size > 0, "no pair of the two margins meets");
  for (const [lower, upper] of matched) {
    assert.ok(distance(closed(points.get(lower)!), points.get(lower)!.rest) < 1e-9, `lower ${lower} left its rest`);
    assert.ok(distance(closed(points.get(upper)!), points.get(lower)!.rest) < 1e-9, `upper ${upper} missed ${lower}`);
  }
  const upper: AutoMovieVector3Tuple[] = [0, 1, 2, 3].map((v) => closed(points.get(v)!));
  for (let i: number = 1; i < upper.length; ++i)
    assert.ok(distance(upper[i - 1]!, upper[i]!) < 0.005, `${i} parted from its neighbour`);
});
