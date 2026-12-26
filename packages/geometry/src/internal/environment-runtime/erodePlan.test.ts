import type { IAutoMovieEnvironmentPlanPoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { erodePlan } from "./erodePlan";

const ring = (...corners: readonly (readonly [number, number])[]): IAutoMovieEnvironmentPlanPoint[] => corners.map(([x, z]) => ({ x, z }));
const box = (x: number, z: number, width: number, depth: number): IAutoMovieEnvironmentPlanPoint[] =>
  ring([x, z], [x + width, z], [x + width, z + depth], [x, z + depth]);
const area = (corners: readonly IAutoMovieEnvironmentPlanPoint[]): number =>
  Math.abs(measurePlanarArea(corners.map(({ x, z }) => ({ x, y: z }))));
const close = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9;

/** Area of each part without its holes, the smallest first. */
function areas(parts: ReturnType<typeof erodePlan>): number[] {
  return parts.map(({ boundary, holes }) => area(boundary) - holes.reduce((sum, hole) => sum + area(hole), 0)).sort((a, b) => a - b);
}

/** Two rooms of two metres, joined by a neck of one metre length and a given width. */
function rooms(width: number): IAutoMovieEnvironmentPlanPoint[] {
  const [low, high] = [1 - width / 2, 1 + width / 2];
  return ring([0, 0], [2, 0], [2, low], [3, low], [3, 0], [5, 0], [5, 2], [3, 2], [3, high], [2, high], [2, 2], [0, 2]);
}

test("a neck narrower than twice the distance parts the plan, and a wider one does not", (): void => {
  const parted = erodePlan(rooms(0.4), [], 0.25);
  assert.equal(parted.length, 2);
  for (const each of areas(parted)) assert.ok(close(each, 1.5 * 1.5));
  // The neck keeps 0.1 m of its 0.6 m. It runs through the wall and the margin on both sides of it.
  const joined = erodePlan(rooms(0.6), [], 0.25);
  assert.equal(joined.length, 1);
  assert.ok(close(areas(joined)[0]!, 2 * 1.5 * 1.5 + 0.1 * 1.5));
});

test("both ways round a ring give the same plan", (): void => {
  for (const width of [0.4, 0.6]) {
    const one = areas(erodePlan(rooms(width), [], 0.25));
    const other = areas(erodePlan(rooms(width).reverse(), [], 0.25));
    assert.equal(one.length, other.length);
    for (const [i, each] of one.entries()) assert.ok(close(each, other[i]!));
  }
});

test("a hole near the wall opens into it, and one in the middle stays a hole", (): void => {
  const open = erodePlan(box(0, 0, 3, 3), [box(0.3, 1.3, 0.4, 0.4)], 0.25);
  assert.equal(open.length, 1);
  assert.equal(open[0]!.holes.length, 0);
  // The hole grows to 0.05 and 0.95 along x and to 0.9 m along z. What lies beyond 0.25 is new.
  assert.ok(close(areas(open)[0]!, 2.5 * 2.5 - 0.7 * 0.9));
  const kept = erodePlan(box(0, 0, 3, 3), [box(1.3, 1.3, 0.4, 0.4)], 0.25);
  assert.equal(kept[0]!.holes.length, 1);
  assert.ok(close(areas(kept)[0]!, 2.5 * 2.5 - 0.9 * 0.9));
});

test("a hole that spans the plan from wall to wall parts it", (): void => {
  const parts = erodePlan(box(0, 0, 4, 2), [box(1.8, 0.2, 0.4, 1.6)], 0.25);
  assert.equal(parts.length, 2);
  for (const each of areas(parts)) assert.ok(close(each, (1.8 - 0.5) * 1.5));
});

test("a plan that crosses itself is eroded in each of its parts", (): void => {
  // Two triangles with a side of 4 and a height of 2 metres each, tip to tip.
  const parts = erodePlan(ring([0, 0], [4, 4], [4, 0], [0, 4]), [], 0.25);
  assert.equal(parts.length, 2);
  // Such a triangle has an inner circle of 2 / (1 + √2) metres and shrinks towards its middle.
  const share: number = 1 - 0.25 * (1 + Math.SQRT2) / 2;
  for (const each of areas(parts)) assert.ok(close(each, 4 * share * share));
});

test("a plan that is nowhere wide enough leaves nothing", (): void => {
  assert.deepEqual(erodePlan(box(0, 0, 9, 0.4), [], 0.25), []);
  assert.equal(erodePlan(box(0, 0, 9, 0.4), [], 0).length, 1);
});

test("nothing that is left lies nearer to a sharp corner than the distance", (): void => {
  // A spike of a wall points into the middle of the plan.
  const spike: readonly [number, number] = [2, 2];
  const parts = erodePlan(ring([0, 0], [1.9, 0], spike, [2.1, 0], [4, 0], [4, 4], [0, 4]), [], 0.5);
  assert.equal(parts.length, 1);
  for (const { boundary } of parts) for (const [i, a] of boundary.entries()) {
    const b = boundary[(i + 1) % boundary.length]!;
    for (let k = 0; k <= 20; ++k) {
      const [x, z] = [a.x + (b.x - a.x) * k / 20, a.z + (b.z - a.z) * k / 20];
      const away: number = Math.hypot(x - spike[0], z - spike[1]);
      assert.ok(away > 0.5 - 1e-9, `${x} ${z}`);
    }
  }
  // Straight sides around the tip take at most the corner of a square more.
  assert.ok(parts[0]!.boundary.some(({ x, z }) => Math.hypot(x - spike[0], z - spike[1]) < 0.5 * Math.SQRT2 + 1e-9));
});

test("a floor whose erosion meets in one corner parts into two regions, even when turned", (): void => {
  // Two 2x2 rooms overlapping in a 0.5x0.5 corner; eroding by 0.25 leaves two 1.5x1.5 squares touching at (1.75, 1.75).
  const cornerPinch = ring([0, 0], [2, 0], [2, 1.5], [3.5, 1.5], [3.5, 3.5], [1.5, 3.5], [1.5, 2], [0, 2]);
  const aligned = erodePlan(cornerPinch, [], 0.25);
  assert.equal(aligned.length, 2);
  for (const each of areas(aligned)) assert.ok(close(each, 1.5 * 1.5));

  // Turn the same floor by 30 degrees so the shared corner sits off the axes with floating-point rounding.
  const cos: number = Math.cos(Math.PI / 6);
  const sin: number = Math.sin(Math.PI / 6);
  const turned = cornerPinch.map(({ x, z }) => ({ x: x * cos - z * sin, z: x * sin + z * cos }));
  const rotated = erodePlan(turned, [], 0.25);
  assert.equal(rotated.length, 2);
  for (const each of areas(rotated)) assert.ok(close(each, 1.5 * 1.5));
});
