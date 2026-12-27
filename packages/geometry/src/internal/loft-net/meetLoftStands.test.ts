import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftSolid } from "../loft-solid/ILoftSolid";
import { prepareLoftSolid } from "../loft-solid/prepareLoftSolid";
import { readLoftComposition } from "../loft-solid/readLoftComposition";
import type { ILoftStand } from "./ILoftStand";
import { listLoftStands } from "./listLoftStands";
import { meetLoftStands } from "./meetLoftStands";
import { placeOnStand } from "./placeOnStand";

const { acos, atan2, cos, hypot, sin } = AutoMovieGeometryMath;
/** A cubic through sixteen points leaves its circle by about a thousandth of the radius. */
const NEAR: number = 0.03;

/** A ball of radius 10 at the origin. */
const BALL: ILoftSolid = prepareLoftSolid({
  detail: 0.8, start: [0, -10, 0], end: [0, 10, 0],
  rows: [1, 2, 3, 4, 5, 6, 7].map((i) => Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
    const wide: number = 10 * sin(Math.PI * i / 8);
    return [wide * cos(Math.PI * j / 8), -10 * cos(Math.PI * i / 8), wide * sin(Math.PI * j / 8)];
  })),
});

/** The ball moved to a middle, and the cell of it that looks at a place. */
function ball(x: number, y: number): { stand: ILoftStand; cellAt: (place: AutoMovieVector3Tuple) => number } {
  const [stand] = listLoftStands({
    type: "part", name: "ball", solid: BALL, root: 0, frame: { axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [x, y, 0] },
  }) as [ILoftStand];
  return {
    stand,
    cellAt: ([a, b, c]) => {
      const [dx, dy] = [a - x, b - y];
      return placeOnStand(stand, acos(-dy / hypot(dx, dy, c)) * 8 / Math.PI - 1, atan2(c, dx) / (2 * Math.PI)).cell;
    },
  };
}

const meet = (balls: readonly ReturnType<typeof ball>[], from: AutoMovieVector3Tuple, joined: boolean = false): ReturnType<typeof meetLoftStands> =>
  meetLoftStands({ stands: balls.map(({ stand }) => stand), joined: () => joined, cells: balls.map(({ cellAt }) => cellAt(from)), from });

const isNear = (one: readonly number[], other: readonly number[]): void =>
  one.forEach((v, a) => assert.ok(Math.abs(v - other[a]!) < NEAR, `${one.join(", ")} instead of ${other.join(", ")}`));

test("three balls meet at the place that is as far from all their middles", () => {
  // From x = 0 and 25 + y² + z² = (y - 8)² + z² = 100.
  const met = meet([ball(-5, 0), ball(5, 0), ball(0, 8)], [1, 3.5, 7]);
  assert.ok(met);
  isNear(met.at, [0, 39 / 16, Math.sqrt(75 - (39 / 16) * (39 / 16))]);
  for (const { distance } of met.places) assert.ok(Math.abs(distance) < 0.01);
});

test("two balls meet across their circle, at the side from which the place came", () => {
  const met = meet([ball(-5, 0), ball(5, 0)], [0.7, 6, 4]);
  assert.ok(met);
  // Both balls are round about the x axis, so the way across the circle keeps the angle about it.
  isNear(met.at, [0, 6, 4].map((v) => v * Math.sqrt(75 / 52)));
});

test("two balls meet also from a place at which their skins look almost the same way", () => {
  // The normals differ by 7 degrees, by 1 and by a tenth. Where on their circle they are met is left open.
  for (const y of [1.5, 0.2, 0.02]) {
    const met = meet([ball(-5, 0), ball(5, 0)], [12, y, 0]);
    assert.ok(met, `none from ${y}`);
    isNear([met.at[0], hypot(met.at[1], met.at[2])], [0, Math.sqrt(75)]);
  }
});

test("two joined balls that hardly meet do so on the skin that fills the gap round them", () => {
  const balls = [ball(-9.8, 0), ball(9.8, 0)];
  const met = meet(balls, [0, 3, 1], true);
  assert.ok(met);
  assert.ok(Math.abs(met.places[0]!.distance - met.places[1]!.distance) < 0.02);
  // Without a gap they meet in a circle of a radius of 2.
  assert.ok(hypot(met.at[1], met.at[2]) > 2.5, `${met.at.join(", ")}`);
  const union: ILoftComposition = { type: "union", radius: 0, children: balls.map(({ stand }) => stand.part) };
  assert.ok(Math.abs(readLoftComposition(union, ...met.at)!.distance) < 0.02, `${readLoftComposition(union, ...met.at)!.distance}`);
});

test("balls that stand apart, or in one place, meet nowhere", () => {
  assert.equal(meet([ball(-15, 0), ball(15, 0)], [0, 3, 1]), null);
  assert.equal(meet([ball(0, 0), ball(0, 0)], [7, 0, 6]), null);
});
