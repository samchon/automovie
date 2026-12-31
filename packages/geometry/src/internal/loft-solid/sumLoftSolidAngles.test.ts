import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftSolid } from "./ILoftSolid";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { sumLoftSolidAngles } from "./sumLoftSolidAngles";

const RADIUS: number = 10;

/** A closed ball of 16 meridians and 7 rings about the origin. */
function ball(): ILoftSolid {
  return prepareLoftSolid({
    detail: 1.5,
    rows: [1, 2, 3, 4, 5, 6, 7].map((i) => {
      const level: number = Math.PI * i / 8;
      return Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
        const turn: number = Math.PI * j / 8;
        const wide: number = RADIUS * Math.sin(level);
        return [wide * Math.cos(turn), -RADIUS * Math.cos(level), wide * Math.sin(turn)];
      });
    }),
    start: [0, -RADIUS, 0],
    end: [0, RADIUS, 0],
  });
}

/** The same solid that counts how many of its coordinates are read. */
function counted(solid: ILoftSolid): { readonly solid: ILoftSolid; readonly reads: () => number } {
  let reads: number = 0;
  const positions: Float64Array = new Proxy(solid.positions, {
    get: (target, key): unknown => {
      ++reads;
      return Reflect.get(target, key);
    },
  });
  return { solid: { ...solid, positions, areas: solid.areas }, reads: () => reads };
}

/** Area of the triangles, each half the length of the cross product of two edges. */
function areaOf({ positions, triangles }: ILoftSolid): number {
  let area: number = 0;
  for (let k: number = 0; k < triangles.length; k += 3) {
    const [a, b, c] = [0, 1, 2].map((i) =>
      [0, 1, 2].map((d) => positions[3 * triangles[k + i]! + d]!));
    const u: number[] = [0, 1, 2].map((d) => b![d]! - a![d]!);
    const v: number[] = [0, 1, 2].map((d) => c![d]! - a![d]!);
    area += Math.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!) / 2;
  }
  return area;
}

test("bounded dipoles round to the winding number of the complete sum", (): void => {
  const solid: ILoftSolid = ball();
  assert.ok(solid.areas !== undefined);
  assert.ok(Math.abs(solid.areas[0]! - areaOf(solid)) <= 1e-9 * solid.areas[0]!);
  const complete: ILoftSolid = { ...solid, areas: undefined };
  // Places on a ray that leaves the ball through its surface, none of them on it.
  for (let step: number = 0; step < 48; ++step) {
    const at: number = 0.37 + step;
    const exact: number = sumLoftSolidAngles(complete, at, at / 7, at / 11) / (4 * Math.PI);
    const read: number = sumLoftSolidAngles(solid, at, at / 7, at / 11) / (4 * Math.PI);
    // The surface lies within a fifth of the radius of the sphere through its rows.
    const inside: boolean = Math.hypot(at, at / 7, at / 11) < 0.8 * RADIUS;
    const outside: boolean = Math.hypot(at, at / 7, at / 11) > 1.2 * RADIUS;
    if (inside) assert.ok(Math.abs(Math.abs(exact) - 1) <= 1e-9, `${exact} at ${at}`);
    if (outside) assert.ok(Math.abs(exact) <= 1e-9, `${exact} at ${at}`);
    assert.equal(Math.abs(Math.round(read)), Math.abs(Math.round(exact)), `at ${at}`);
  }
});

test("a far solid is counted by its dipole without reading a triangle", (): void => {
  const solid: ILoftSolid = ball();
  const far = counted(solid);
  const read: number = sumLoftSolidAngles(far.solid, 200, 0, 0);
  assert.equal(far.reads(), 0);
  // What the dipole leaves out stays within 2 A r / g^3, here of the root node.
  const radius: number = solid.dipoles[6]!;
  const gap: number = Math.hypot(200 - solid.dipoles[3]!, solid.dipoles[4]!, solid.dipoles[5]!) - radius;
  assert.ok(Math.abs(read) <= 2 * solid.areas![0]! * radius / (gap * gap * gap), `${read}`);
  const complete = counted({ ...solid, areas: undefined });
  sumLoftSolidAngles(complete.solid, 200, 0, 0);
  // Every corner of every triangle has three coordinates.
  assert.equal(complete.reads(), 3 * solid.triangles.length);
});
