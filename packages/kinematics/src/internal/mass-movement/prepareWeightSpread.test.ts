import { AutoMovieGeometryPlanarHull } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILevelPoint } from "./ILevelPoint";
import { prepareWeightSpread } from "./prepareWeightSpread";

const hull = AutoMovieGeometryPlanarHull.prepareVertices("x", "z");

/** Supports by their size in metres and by where they stand. */
const SUPPORTS: readonly { readonly name: string; readonly corners: readonly ILevelPoint[] }[] = [
  { name: "a square", corners: rounded(4, 0.1, 0) },
  { name: "a round pad, whose corners share one plane", corners: rounded(16, 0.05, 3) },
  { name: "two feet", corners: hull([-0.12, 0.12].flatMap((x) => [[-0.05, -0.1], [0.05, -0.1], [0.05, 0.2], [-0.05, 0.2]].map(([dx, dz]) => ({ x: x + dx!, z: dz! + 2 * x })))) },
  { name: "the hooves of a wide animal", corners: [{ x: -0.4, z: -1 }, { x: 0.35, z: -0.9 }, { x: 0.5, z: 0.8 }, { x: -0.3, z: 1.1 }] },
  { name: "three struts", corners: [{ x: 0, z: 0 }, { x: 4, z: 0.5 }, { x: 1, z: 3 }] },
];

test.each(SUPPORTS)("the greatest spread of a weight over $name is that of its best three corners", ({ corners }): void => {
  const spreadAt = prepareWeightSpread(corners);
  const size: number = Math.max(...corners.flatMap((a) => corners.map((b) => (a.x - b.x) * (a.x - b.x) + (a.z - b.z) * (a.z - b.z))));
  for (let index: number = 0; index < 200; ++index) {
    // Parts of the weight that step through all corners give places everywhere inside.
    const parts: readonly number[] = corners.map((_, corner) => ((index + 1) * (corner + 1) * (corner + 3)) % 17);
    const whole: number = parts.reduce((sum, part) => sum + part, 0);
    if (whole === 0) continue;
    const place: ILevelPoint = {
      x: corners.reduce((sum, { x }, corner) => sum + (x * parts[corner]!) / whole, 0),
      z: corners.reduce((sum, { z }, corner) => sum + (z * parts[corner]!) / whole, 0),
    };
    const [found, expected] = [spreadAt(place), byTriples(corners, place)];
    assert.ok(Math.abs(found - expected) <= 1e-12 * size, `${found} for ${expected} at ${JSON.stringify(place)}`);
  }
  for (const corner of corners) assert.ok(spreadAt(corner) <= 1e-12 * size, "a weight on one corner has no spread");
});

test("corners on one line hold no turn", (): void => {
  assert.equal(prepareWeightSpread([{ x: 0, z: 0 }, { x: 1, z: 0 }])({ x: 0.5, z: 0 }), 0);
});

function rounded(count: number, radius: number, away: number): readonly ILevelPoint[] {
  const [cosine, sine] = count === 4 ? [0, 1] : [0.9238795325112867, 0.3826834323650898];
  const corners: ILevelPoint[] = [];
  let [x, z]: readonly [number, number] = [radius, 0];
  for (let corner: number = 0; corner < count; ++corner) {
    corners.push({ x: x + away, z: z - away });
    [x, z] = [cosine * x - sine * z, sine * x + cosine * z];
  }
  return corners;
}

/** The spread of the weight over each three corners around a place, and of these the greatest. */
function byTriples(corners: readonly ILevelPoint[], place: ILevelPoint): number {
  const arms: readonly ILevelPoint[] = corners.map(({ x, z }) => ({ x: x - place.x, z: z - place.z }));
  let most: number = 0;
  for (const [i, a] of arms.entries())
    for (const [j, b] of arms.slice(i + 1).entries())
      for (const c of arms.slice(i + j + 2)) {
        const whole: number = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
        if (whole === 0) continue;
        const parts: readonly number[] = [b.x * c.z - b.z * c.x, c.x * a.z - c.z * a.x, a.x * b.z - a.z * b.x].map((part) => part / whole);
        if (parts.some((part) => part < -1e-12)) continue;
        most = Math.max(most, [a, b, c].reduce((sum, { x, z }, index) => sum + parts[index]! * (x * x + z * z), 0));
      }
  return most;
}
