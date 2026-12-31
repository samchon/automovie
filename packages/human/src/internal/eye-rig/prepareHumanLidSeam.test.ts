import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert";
import { test } from "vitest";

import type { IHumanLidPoint } from "./IHumanLidPoint";
import { matchHumanLidArcs } from "./matchHumanLidArcs";
import { prepareHumanLidSeam } from "./prepareHumanLidSeam";
import { turnHumanLidRay } from "./turnHumanLidRay";

test.each([8, 16])("reciprocal pairs preserve the first nearest sample on %i stations", (count): void => {
  const even: number[] = Array.from({ length: count + 1 }, (_, i) => i / count);
  const repeats: number[] = even.flatMap((place, i) => i % 2 ? [place, place] : [place]);
  const uneven: number[] = [0, 1 / (2 * count), 3 / (2 * count), 0.5, 1];
  const work: number[] = [];
  for (const [a, b] of [[even, even], [repeats, uneven], [uneven, repeats], [repeats, repeats],
    [even.map(() => 0), even], [even, [0, 1]]] as const) {
    const nearest = (row: readonly number[], value: number): number => {
      const gaps = row.map((point) => Math.abs(point - value));
      return gaps.indexOf(Math.min(...gaps));
    };
    const expected: [number, number][] = [];
    for (let i = 1; i + 1 < a.length; ++i) {
      const j = nearest(b, a[i]!);
      if (j > 0 && j + 1 < b.length && nearest(a, b[j]!) === i) expected.push([i, j]);
    }
    let reads = 0;
    const measured = (row: readonly number[]) => new Proxy(row, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    assert.deepEqual(matchHumanLidArcs(measured(a), measured(b)), expected);
    // A merge in each direction visits each position at most twice.
    work.push(Math.max(0, reads - 2 * (a.length + b.length)));
  }
  assert.deepEqual(work, work.map(() => 0));
});

/** A resting sample, one clearance off a globe of twelve millimetres. */
function sample(x: number, y: number, z: number): IHumanLidPoint {
  const scale: number = 0.0125 / AutoMovieGeometryMath.hypot(x, y, z);
  const rest: AutoMovieVector3Tuple = [scale * x, scale * y, scale * z];
  return {
    rest, gap: 0.0005, turn: [0, 0, 0], lift: 0,
  };
}

/** Where a sample lies once its lid has closed. */
function closed({ rest, turn, gap, lift }: IHumanLidPoint): AutoMovieVector3Tuple {
  const scale: number = (0.012 + gap + lift) / AutoMovieGeometryMath.hypot(...rest);
  return turnHumanLidRay(rest, ...turn).map((value: number): number => scale * value) as AutoMovieVector3Tuple;
}

function distance(p: AutoMovieVector3Tuple, q: AutoMovieVector3Tuple): number {
  return AutoMovieGeometryMath.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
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
  prepareHumanLidSeam([[0, 1, 2, 3, 4], [0, 5, 6, 7, 4]], points, 1, matched, []);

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
