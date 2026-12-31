import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IVesselFaces } from "./IVesselFaces";
import { fillVessel } from "./fillVessel";
import { prepareTilts } from "./prepareTilts";

/** Outward faces of a box whose corner `i` takes the far side of x, y and z by the bits of `i`. */
const OUTWARD: readonly number[] = [
  0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5, 0, 1, 5, 0, 5, 4,
  2, 6, 7, 2, 7, 3, 0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6,
];
const ABOUT: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** Search a box and count the tilts at which its contents are read. */
const boxOf = (
  low: readonly number[],
  high: readonly number[],
  lip: IAutoMovieVector3,
  turn: number = 0,
) => {
  const [cosine, sine]: [number, number] = [Math.cos(turn), Math.sin(turn)];
  const positions: number[] = Array.from({ length: 8 }, (_, i) => {
    const x: number = (i & 1 ? high : low)[0]!;
    const y: number = (i & 2 ? high : low)[1]!;
    const z: number = (i & 4 ? high : low)[2]!;
    return [cosine * x - sine * y, sine * x + cosine * y, z];
  }).flat();
  const areas: number[] = [];
  for (let first: number = 0; first < OUTWARD.length; first += 3) {
    const along = (side: number): number[] => [0, 1, 2].map((axis) =>
      positions[3 * OUTWARD[first + side]! + axis]! - positions[3 * OUTWARD[first]! + axis]!);
    const u: number[] = along(1);
    const v: number[] = along(2);
    for (const [i, j] of [[1, 2], [2, 0], [0, 1]] as const) areas.push((u[i]! * v[j]! - u[j]! * v[i]!) / 2);
  }
  const faces: IVesselFaces = {
    vertices: Float64Array.from(positions),
    corners: Int32Array.from(OUTWARD),
    areas: Float64Array.from(areas),
    volume: low.reduce((product, value, axis) => product * (high[axis]! - value), 1),
  };
  const room = fillVessel({ positions, indices: OUTWARD });
  let reads: number = 0;
  const tilt = prepareTilts({ faces, about: ABOUT, lip, holds: (up) => { ++reads; return room.holds(up, lip); } });
  return (share: number): { readonly degrees: number; readonly reads: number } => {
    reads = 0;
    const degrees: number = tilt(share);
    return { degrees, reads };
  };
};

describe("prepareTilts", () => {
  test("a changing section needs at most one extra volume reading at the first loss", () => {
    for (const width of [128, 256]) {
      const search = boxOf([0, 0, 0], [width, 1, 1], { x: 0, y: 1, z: 0 });
      // A diagonal through the lip and the opposite lower edge bisects the box.
      const exact: number = Math.atan(1 / width) * 180 / Math.PI;
      const first = search(0.5);
      assert.ok(Math.abs(first.degrees - exact) <= 0.001, `${first.degrees} is not ${exact}`);
      // Two ends of the first row, four halvings and one change of section.
      assert.ok(first.reads <= 2 + 4 + 1);
      const next = search(0.5);
      assert.equal(next.degrees, first.degrees);
      assert.ok(next.reads <= 4 + 1);
    }
  });

  test("a loss in the last row before a quarter turn takes four halvings, and a second search reads no row again", () => {
    // Past 45 degrees a unit box holds half the cotangent of its tilt below the lower edge of its lip.
    const search = boxOf([0, 0, 0], [1, 1, 1], { x: 0, y: 1, z: 0 });
    const exact: number = Math.atan(50) * 180 / Math.PI;
    const first = search(0.01);
    assert.ok(Math.abs(first.degrees - exact) <= 0.3125, `${first.degrees} is not ${exact}`);
    // The tilts from 0 to 90 degrees are 19 rows, and four halvings of 5 degrees leave 0.3125.
    assert.equal(first.reads, 19 + 4);
    assert.deepEqual(search(0.01), { degrees: first.degrees, reads: 4 });
  });

  test("a plate that always holds just the share is proven with bounded work however thin it is", () => {
    // Every plane through its middle halves a plate. When the plane passes along it, the halves change places.
    for (const width of [2 ** -10, 2 ** -20]) {
      const { degrees, reads } = boxOf([-width / 2, -0.5, -0.5], [width / 2, 0.5, 0.5], { x: 0, y: 0, z: 0 })(0.5);
      assert.equal(degrees, 180);
      // Near that tilt the search has to go below the rows. Even steps of that width would be 180 * 2^20 or more.
      assert.ok(reads > 100, `${reads}`);
      assert.ok(reads <= 8192, `${reads}`);
    }
  });

  test("a plate as thin as its rounding ends without a proof that its rounding cannot give", () => {
    const search = boxOf([-0.5, -(2 ** -47), -0.5], [0.5, 2 ** -47, 0.5], { x: 0, y: 0, z: 0 }, 0.3);
    // All 37 rows at most, and four halvings in the step that bears an answer.
    assert.ok(search(0.5).reads <= 37 + 4);
  });
});
