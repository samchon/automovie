import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { layHumanHairBase } from "./layHumanHairBase";

/** Radius of the round head, metres. */
const RADIUS: number = 0.09;

const cranium: IHumanHairCranium = {
  centre: [0, 0, 0], breadth: RADIUS, depth: RADIUS, height: RADIUS, neck: -1,
  radius: (): number => RADIUS,
  obstruct: (): null => null,
};

test("a flat guide keeps its length and follows the skin at less than a millimetre", (): void => {
  for (const length of [0.012, 0.03]) {
    const points: number[] = layHumanHairBase(cranium, [0, RADIUS, 0], [0, 1, 0], [0.6, 0, 0.8], length);
    const guide: AutoMovieVector3Tuple[] = [];
    for (let k: number = 0; k < points.length; k += 3)
      guide.push([points[k]!, points[k + 1]!, points[k + 2]!]);
    assert.deepEqual(guide[0], [0, RADIUS, 0]);
    let extent: number = 0;
    for (let k: number = 1; k < guide.length; ++k) {
      const [a, b]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [guide[k - 1]!, guide[k]!];
      extent += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const away: number = Math.hypot(...b) - RADIUS;
      assert.ok(away > 0 && away < 0.001, `${away}`);
      // The chord stays outside the round skin too.
      assert.ok(Math.hypot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2) > RADIUS);
    }
    assert.ok(nclose(extent, length, 1e-12));
    // It runs on along the great circle that it starts on.
    const tip: AutoMovieVector3Tuple = guide.at(-1)!;
    assert.ok(nclose(0.8 * tip[0] - 0.6 * tip[2], 0, 1e-12));
    const turned: number = Math.atan2(0.6 * tip[0] + 0.8 * tip[2], tip[1]);
    assert.ok(turned > 0.97 * length / RADIUS && turned <= length / RADIUS);
  }
});

test("a flat guide rooted beside an edge leaves over the edge, not through the corner", (): void => {
  const half: number = 0.1;
  // A cube, whose skin a ray from the centre meets on its largest component.
  const cube: IHumanHairCranium = {
    ...cranium,
    radius: (direction: AutoMovieVector3Tuple): number => half / Math.max(...direction.map(Math.abs)),
  };
  const root: AutoMovieVector3Tuple = [half - 0.001, half, 0.01];
  const points: number[] = layHumanHairBase(cube, root, [0, 1, 0], [1, 0, 0], 0.018);
  for (let k: number = 0; k + 3 < points.length; k += 3)
    for (let share: number = 0.01; share <= 1; share += 0.01) {
      const at: number[] = [0, 1, 2].map((c: number): number =>
        points[k + c]! + share * (points[k + 3 + c]! - points[k + c]!));
      assert.ok(Math.max(...at.map(Math.abs)) > half, `${k / 3} ${share}`);
    }
});
