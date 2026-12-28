import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanTestShoulder } from "../../test/skin-rig/createHumanTestShoulder";
import { readHumanShoulderWall } from "./readHumanShoulderWall";
import { seatHumanShoulder } from "./seatHumanShoulder";
import { shoulderHumanTrunk } from "./shoulderHumanTrunk";
import { tautHumanShoulder } from "./tautHumanShoulder";

type Point = AutoMovieVector3Tuple;

const seat = (factor: number = 1) => {
  const { trunk, rows, joints, body, half } = createHumanTestShoulder(factor);
  const wall = readHumanShoulderWall(trunk)!;
  const skin = tautHumanShoulder(wall, rows, joints, body, half)!;
  const { columns } = shoulderHumanTrunk(trunk, wall, skin);
  return { rows, skin, over: skin.over(columns), seated: seatHumanShoulder(rows, skin, columns, joints, body, half) };
};
const { rows, skin, over, seated } = seat();

/** Points of the front (1) or the back (-1) of the seated arm that look straight there, where the whole taut skin counts. */
const facing = (sign: 1 | -1): Point[] => seated.flatMap((row, i) => row.filter((point, k) =>
  sign * rows[i]![k]![2] > 30 && skin.weight(point) === 1));

test("the arm and the trunk have one position and one slope at the seam", () => {
  for (const sign of [1, -1] as const) {
    const near: Point[] = facing(sign).filter((point) => Math.abs(skin.seam(point)) < 4);
    assert.ok(near.length > 5);
    for (const point of near) {
      // Four millimetres past the seam a dive with a common slope has gone half a millimetre.
      assert.ok(Math.abs(sign * point[2] - over(point, sign)) < 0.7, `${point}: ${over(point, sign)}`);
      assert.ok(Math.abs(sign * point[2] - skin.taut(point, sign)) < 0.7, `${point}: ${skin.taut(point, sign)}`);
    }
  }
});

test("the root lies under the trunk before the seam, and the arm carries the taut skin past it", () => {
  for (const sign of [1, -1] as const) for (const point of facing(sign)) {
    const past: number = skin.seam(point);
    if (past < -8) assert.ok(sign * point[2] < over(point, sign) - 1, `${point}`);
    if (past > 8) {
      assert.ok(sign * point[2] >= skin.taut(point, sign) - 0.1, `${point}`);
      assert.ok(sign * point[2] > over(point, sign) + 1, `${point}`);
    }
  }
});

test("only the depth moves, and the ridge, the sides and all from the axillary tape downwards stay", () => {
  seated.forEach((row, i) => row.forEach((point, k) => {
    const own: Point = rows[i]![k]!;
    assert.deepEqual(point.slice(0, 2), own.slice(0, 2));
    if (k % 24 === 0 || own[1] >= 150 || own[1] <= 60) assert.deepEqual(point, own);
  }));
});

test("the seat turns no face over", () => {
  const normal = (grid: typeof seated, i: number, j: number, di: number, dj: number) =>
    V.cross(V.sub(grid[i + di]![j]!, grid[i]![j]!), V.sub(grid[i]![(j + dj + 48) % 48]!, grid[i]![j]!));
  for (let i = 0; i < rows.length; ++i) for (let j = 0; j < 48; ++j)
    for (const di of [-1, 1]) for (const dj of [-1, 1])
      if (rows[i + di]) assert.ok(V.dot(normal(rows, i, j, di, dj), normal(seated, i, j, di, dj)) > 0, `${rows[i]![j]}`);
});

test("finer rows and columns lay the same shoulder", () => {
  const fine = seat(2).seated;
  seated.forEach((row, i) => row.forEach((point, k) => {
    if (Math.abs(rows[i]![k]![2]) > 30 && skin.weight(point) === 1) assert.ok(V.norm(V.sub(point, fine[2 * i]![2 * k]!)) < 0.5, `${point} and ${fine[2 * i]![2 * k]}`);
  }));
});
