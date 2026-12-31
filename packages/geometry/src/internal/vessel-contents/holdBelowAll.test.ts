import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IVesselFaces } from "./IVesselFaces";
import { cutBelow } from "./cutBelow";
import { holdBelowAll } from "./holdBelowAll";
import { measureBelow } from "./measureBelow";

/** Corners of an L of three unit squares, counterclockwise. */
const OUTLINE = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]] as const;

/** The L as a room between z = 0 and z = 1. */
function lRoom(): { readonly faces: IVesselFaces; readonly triangles: readonly number[] } {
  const vertices: number[] = [0, 1].flatMap((z) => OUTLINE.flatMap(([x, y]) => [x, y, z]));
  const caps: readonly (readonly [number, number, number])[] = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]];
  const corners: number[] = [
    ...caps.flatMap(([a, b, c]) => [a, c, b, a + 6, b + 6, c + 6]),
    ...OUTLINE.flatMap((_, a) => {
      const b: number = (a + 1) % OUTLINE.length;
      return [a, b, b + 6, a, b + 6, a + 6];
    }),
  ];
  const areas: number[] = [];
  for (let t: number = 0; t < corners.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((side) => vertices.slice(3 * corners[t + side]!, 3 * corners[t + side]! + 3)) as [number[], number[], number[]];
    const u: number[] = b.map((value, axis) => value - a[axis]!);
    const v: number[] = c.map((value, axis) => value - a[axis]!);
    for (const [i, j] of [[1, 2], [2, 0], [0, 1]] as const) areas.push((u[i]! * v[j]! - u[j]! * v[i]!) / 2);
  }
  return {
    faces: { vertices: Float64Array.from(vertices), corners: Int32Array.from(corners), areas: Float64Array.from(areas), volume: 3 },
    triangles: corners.flatMap((corner) => vertices.slice(3 * corner, 3 * corner + 3)),
  };
}

test("the room below several planes equals the room that is cut by one after another", () => {
  const { faces, triangles } = lRoom();
  const normals: readonly IAutoMovieVector3[] = [
    { x: 0.6, y: 0.8, z: 0 }, { x: -0.28, y: 0.96, z: 0 }, { x: 0, y: 0.6, z: 0.8 },
  ];
  // The planes meet in the notch beside the room and at two places inside it.
  for (const point of [{ x: 1.25, y: 1.25, z: 0.5 }, { x: 0.875, y: 1.125, z: 0.25 }, { x: 0.5, y: 1.75, z: 0.75 }])
    for (const planes of [[0], [0, 1], [1, 2], [0, 1, 2], [2, 1, 0]].map((order) => order.map((i) => normals[i]!))) {
      const heights: number[] = planes.map(({ x, y, z }) => x * point.x + y * point.y + z * point.z);
      let rest: readonly number[] = triangles;
      for (const [i, { x, y, z }] of planes.entries()) {
        if (i === planes.length - 1) break;
        const { walls, lid } = cutBelow(rest, [x, y, z], heights[i]!);
        rest = [...walls, ...lid];
      }
      const last: IAutoMovieVector3 = planes.at(-1)!;
      const expected: number = measureBelow(rest, [last.x, last.y, last.z], heights.at(-1)!);
      assert.ok(expected > 0 && expected < 3);
      const held: number = holdBelowAll(faces, planes, point, new Float64Array(12 * planes.length));
      assert.ok(Math.abs(held - expected) < 1e-12, `${held} is not ${expected}`);
    }
});

test("planes that miss the room keep all or nothing, and only their directions count", () => {
  const { faces } = lRoom();
  const depths: Float64Array = new Float64Array(24);
  const along = [{ x: 4, y: 0, z: 0 }, { x: 0, y: 0.25, z: 0 }];
  assert.equal(holdBelowAll(faces, along, { x: 2, y: 2, z: 0 }, depths), 3);
  assert.equal(holdBelowAll(faces, along, { x: 1, y: 0, z: 0 }, depths), 0);
  // What lies below both planes is a box of 0.75 by 1.25 by 1.
  assert.ok(Math.abs(holdBelowAll(faces, along, { x: 0.75, y: 1.25, z: 9 }, depths) - 0.9375) < 1e-14);
});
