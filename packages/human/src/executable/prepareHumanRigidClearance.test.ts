import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanRigidClearance } from "./prepareHumanRigidClearance";

/** A closed box of 10 by 20 by 30 mm about the origin. */
const BOX: IAutoMovieMesh = {
  positions: [0, 1, 2, 3, 4, 5, 6, 7].flatMap((v: number): number[] => [
    v & 1 ? 0.005 : -0.005, v & 2 ? 0.01 : -0.01, v & 4 ? 0.015 : -0.015,
  ]),
  indices: [
    0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4,
    2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5,
  ],
  normals: null, uvs: null, skin: null,
};

/** A quarter turn about +X and a slide. */
function place(points: readonly number[]): number[] {
  return points.map((_: number, i: number): number => {
    const at: number = i - i % 3;
    return [points[at]! + 0.1, -points[at + 2]! + 0.2, points[at + 1]! - 0.3][i % 3]!;
  });
}

test("the clearance follows the piece wherever it turns and slides", (): void => {
  const rest: number[] = [0.02, 0, 0, 0.1, 0, 0, 0, 0, 0, 0.007, 0, 0];
  // The last vertex may not be read, and the one inside at rest never counts.
  const read: ReturnType<typeof prepareHumanRigidClearance> =
    prepareHumanRigidClearance(BOX, rest, Uint8Array.of(1, 1, 1, 0));
  const close = (posed: readonly number[], end: number, want: number): void => {
    for (const to of [(points: readonly number[]): readonly number[] => points, place]) {
      const least: number = read(to(posed), to(Array.from(BOX.positions)), end);
      assert.ok(Math.abs(least - want) < 1e-9, `${least} instead of ${want}`);
    }
  };
  close(rest, Infinity, 0.015);
  // 2 mm under the box's face.
  close([0.003, 0, 0, ...rest.slice(3)], Infinity, -0.002);
  close(rest, 0.01, 0.01);
});
