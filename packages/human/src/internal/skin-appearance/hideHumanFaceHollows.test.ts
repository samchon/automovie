import assert from "node:assert/strict";
import { test } from "vitest";

import { hideHumanFaceHollows } from "./hideHumanFaceHollows";

/** A level floor of 200 mm that a wall of 100 mm meets at x = 0, then lone points on both. */
const WALLED: readonly number[] = [
  0, 0, -0.1, 0.2, 0, -0.1, 0.2, 0, 0.1, 0, 0, 0.1,
  0, 0.1, -0.1, 0, 0.1, 0.1,
];
const FACES: readonly number[] = [0, 2, 1, 0, 3, 2, 0, 4, 5, 0, 5, 3];

/** Hidden share of points on the floor at a distance from the wall, metres. */
function floor(distances: readonly number[], asked: number): number[] {
  const positions: number[] = [...WALLED, ...distances.flatMap((x: number): number[] => [x, 0, 0])];
  const count: number = positions.length / 3;
  const normals: number[] = Array.from({ length: count }, (): number[] => [0, 1, 0]).flat();
  return Array.from(hideHumanFaceHollows(
    positions, normals, FACES,
    Uint8Array.from({ length: count }, (_: unknown, v: number): number => (v < WALLED.length / 3 ? 0 : asked)),
  )).slice(WALLED.length / 3);
}

test("skin is hidden by the skin that stands near it and by nothing far away", (): void => {
  const shares: number[] = floor([0.0005, 0.004, 0.008, 0.05], 1);
  // Half of the light meets a wall at the foot of it, and that hides the place almost whole.
  assert.ok(shares[0]! > 0.75 && shares[0]! <= 1, `${shares[0]}`);
  assert.ok(shares[0]! > shares[1]! && shares[1]! > shares[2]! && shares[2]! > 0);
  assert.equal(shares[3], 0);
});

test("a lid hides half as much, and what is not asked stays open", (): void => {
  const [whole]: number[] = floor([0.004], 1);
  const [lid]: number[] = floor([0.004], 2);
  assert.ok(Math.abs(lid! - whole! / 2) < 1e-6);
  assert.deepEqual(floor([0.004], 0), [0]);
});
