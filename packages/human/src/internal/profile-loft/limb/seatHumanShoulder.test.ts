import { AutoMovieGeometryMath as M, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { seatHumanShoulder } from "./seatHumanShoulder";

type Point = AutoMovieVector3Tuple;

test.each([-1, 1])("a replaced shoulder shares the position and tangent of the trunk on side %s", (sign) => {
  for (const slope of [-0.4, 0.3]) {
    const skin = {
      placeOf: (p: Point) => p[1],
      over: ([x, y, z]: Point) => sign * z - slope * x + 0.3 * y,
    };
    const at = (x: number, y: number) => seatHumanShoulder.meet(
      [x, y, 0], [0, 0, sign], skin, 25,
    );
    assert.deepEqual(at(0, 0), [0, 0, 0]);
    const step = 1e-4;
    for (const tangent of [V.sub(at(step, 0), at(-step, 0)), V.sub(at(0, step), at(0, -step))]) {
      assert.ok(V.norm(tangent) > step);
      assert.ok(Math.abs(skin.over(tangent)) / V.norm(tangent) < 1e-5);
    }
    for (const normal of [[0, 0, -sign], [1, 0, sign * slope]] as Point[]) {
      const own: Point = [0, 0, 2];
      assert.equal(seatHumanShoulder.meet(own, V.unit(normal)!, skin, 25), own);
    }
  }
});

test("the shoulder band has one tangent where its height and breadth limits exchange", () => {
  const joints: Record<string, Point> = {
    leftShoulder: [0, 120, 0], leftUpperArm: [120, 120, 0], leftLowerArm: [120, -180, 0],
  };
  const gap = 27.5 / 3;
  const wall = {
    placeOf: (p: Point) => p[1],
    over: ([, , z]: Point) => z - (45 - gap),
  };
  const read = (y: number, half: number, rise: number, columns: number) => {
    const rows = [5, 0, -5].map((off) =>
      Array.from({ length: columns }, (_, k): Point => {
        const angle = 2 * Math.PI * k / columns;
        return [120 - 45 * M.cos(angle), y + off, 45 * M.sin(angle)];
      }));
    return seatHumanShoulder(rows, wall, joints, {
      axillaHeight: 117.5 - rise, acromialHeight: 117.5 + rise,
    }, half)[1]![columns / 4]![2];
  };
  const epsilon = 1e-4;
  for (const columns of [48, 96, 192]) {
    const z = read(117.5, 45, 27.5, columns);
    const width = 1 / Math.sqrt(1 / (45 * 45) + 1 / (40 * 40) + 2 / (27.5 * 27.5));
    const near = 1 - gap / width;
    assert.ok(Math.abs(z - (45 - gap * near * near)) < 1e-8);
    for (const at of [
      (off: number) => read(117.5 + off, 45, 27.5, columns),
      (off: number) => read(117.5, 40 + off, 80, columns),
      (off: number) => read(117.5 + off, 40, 40, columns),
    ]) {
      const left = (at(0) - at(-epsilon)) / epsilon;
      const right = (at(epsilon) - at(0)) / epsilon;
      assert.ok(Math.abs(left - right) < 1e-5, `${columns} columns, slopes ${left} and ${right}`);
    }
  }
});

test("the shoulder band preserves winding on both diagonals and the independent axillary cut", () => {
  const joints: Record<string, Point> = {
    leftShoulder: [0, 120, 0], leftUpperArm: [120, 120, 0], leftLowerArm: [120, -180, 0],
  };
  const rows = Array.from({ length: 17 }, (_, i) => Array.from({ length: 48 }, (__, k): Point => {
    const angle = k * Math.PI / 24;
    return [120 - 45 * M.cos(angle), 150 - i * 5, 45 * M.sin(angle)];
  }));
  const skin = {
    placeOf: (p: Point) => p[1],
    over: ([x, , z]: Point) => M.hypot(x, z) - 125,
  };
  const seated = seatHumanShoulder(rows, skin, joints, { axillaHeight: 90, acromialHeight: 145 }, 45);
  for (const factor of [2, 4]) {
    const fine = Array.from({ length: 16 * factor + 1 }, (_, i) =>
      Array.from({ length: 48 * factor }, (__, k): Point => {
        const angle = k * Math.PI / (24 * factor);
        return [120 - 45 * M.cos(angle), 150 - i * 5 / factor, 45 * M.sin(angle)];
      }));
    const other = seatHumanShoulder(fine, skin, joints, { axillaHeight: 90, acromialHeight: 145 }, 45);
    for (const i of [4, 6, 8, 9, 10, 11, 12])
      seated[i]!.forEach((point, k) => assert.ok(V.norm(V.sub(point, other[i * factor]![k * factor]!)) < 1e-8));
  }
  for (const half of [0, 24])
    assert.ok(seated[6]!.slice(half, half + 24).some((point, k) => V.norm(V.sub(point, rows[6]![half + k]!)) > 0.01));
  assert.deepEqual(seated.slice(11), rows.slice(11));
  assert.deepEqual(seated.slice(0, 2), rows.slice(0, 2));
  // A contact on the next row used to toggle a 20/27 mm displacement
  // at (120,95,45). Also cross the new physical margin independently.
  const wall = {
    placeOf: (p: Point) => p[1],
    over: ([, , z]: Point) => z - (45 - 5 / 3),
  };
  const shift = (axillaHeight: number) =>
    45 - seatHumanShoulder(rows, wall, joints, { axillaHeight, acromialHeight: 145 }, 45)[11]![12]![2];
  for (const edge of [90, 82]) {
    assert.equal(shift(edge), 0);
    assert.equal(shift(edge + 0.001), 0);
    assert.ok(Math.abs(shift(edge - 0.001)) < 1e-7);
  }
  assert.ok(shift(80) > 0.01);
  for (const di of [-1, 1]) for (const dj of [-1, 1]) {
    const tilted = rows.map((row) => [...row]);
    const at = (off: number) => {
      tilted[11 + di]![12 + dj] = [120 + dj, 80 + off, 44];
      return seatHumanShoulder(tilted, wall, joints, { axillaHeight: 80, acromialHeight: 145 }, 45)[11]![12]!;
    };
    assert.equal(at(-0.001), tilted[11]![12]);
    assert.equal(at(0), tilted[11]![12]);
    assert.ok(45 - at(0.001)[2] < 1e-7);
    assert.ok(45 - at(1)[2] > 0.01);
  }
  const normal = (grid: typeof seated, i: number, j: number, di: number, dj: number) =>
    V.cross(V.sub(grid[i + di]![j]!, grid[i]![j]!), V.sub(grid[i]![(j + dj + 48) % 48]!, grid[i]![j]!));
  for (let i = 0; i < rows.length; ++i) for (let j = 0; j < 48; ++j)
    for (const di of [-1, 1]) for (const dj of [-1, 1])
      if (rows[i + di]) assert.ok(V.dot(normal(rows, i, j, di, dj), normal(seated, i, j, di, dj)) > 0);
});
