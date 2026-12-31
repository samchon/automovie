import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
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

test("an anterior shoulder support meets a projecting chest once with matching end slopes", () => {
  const { trunk } = createHumanTestShoulder(1);
  const depth = (projection: number): number => {
    const wall: readHumanShoulderWall.IWall = {
      chest: 0, bust: 0,
      columns: [[{ ribs: [5, 1, 0], skin: [5, 1, projection], out: [0, 0, 1] }]],
    };
    return shoulderHumanTrunk(trunk, wall, { base: 2, way: () => 10, weight: () => 1 }).columns[0]![0]![2];
  };
  assert.equal(depth(2), 10);
  assert.equal(depth(20), 20);
  const h = 1e-5;
  for (const at of [5, 15]) {
    const left = (depth(at) - depth(at - h)) / h;
    const right = (depth(at + h) - depth(at)) / h;
    assert.ok(Math.abs(left - right) < 1e-5);
  }
});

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

test("the inner cap fits beneath the clavicle while the outer shoulder stays on the acromion", () => {
  for (const factor of [1, 2]) {
    const { trunk, rows, joints, body, half } = createHumanTestShoulder(factor);
    const measures = { ...body, biacromialBreadth: 200, axillaryArmCircumference: 2 * Math.PI * half };
    const wall = readHumanShoulderWall(trunk)!;
    const skin = tautHumanShoulder(wall, rows, joints, measures, half)!;
    const { columns } = shoulderHumanTrunk(trunk, wall, skin);
    const over = skin.over(columns);
    const seated = seatHumanShoulder(rows, skin, columns, joints, measures, half);
    const crown = seated[2 * factor]!;
    for (const sign of [1, -1] as const) {
      const k = (sign === 1 ? 6 : 42) * factor;
      const point = crown[k]!;
      assert.equal(point[1], body.acromialHeight);
      assert.ok(sign * rows[2 * factor]![k]![2] > over(point, sign) + 5);
      assert.ok(sign * point[2] < over(point, sign), String(point));
    }
    for (const [k, point] of crown.entries())
      if (point[0] >= measures.biacromialBreadth / 2) assert.deepEqual(point, rows[2 * factor]![k]);
  }
});

test("the buried root follows the measured crest on either side of the joint", () => {
  for (const factor of [1, 2]) for (const shift of [-18, 0, 18]) {
    const { trunk, rows, joints, body, half } = createHumanTestShoulder(factor);
    const measures = { ...body, biacromialBreadth: 200, axillaryArmCircumference: 2 * Math.PI * half };
    const wall = readHumanShoulderWall(trunk)!;
    const move = ([x, y, z]: Point): Point => [x, y, z + shift];
    const columns = wall.columns.map((column) => column.map(({ skin, ribs, out }) => ({
      skin: move(skin), ribs: move(ribs), out,
    })));
    let reads = 0;
    const skin = tautHumanShoulder({
      bust: wall.bust, columns,
      shoulder: {
        half, turn: 1,
        get depths() {
          ++reads;
          return [[body.acromialHeight, shift]] as const;
        },
      },
    }, rows, joints, measures, half)!;
    const surface = columns.map((column) => column.map((point) => point.skin));
    const free = rows.slice(-6 * factor);
    assert.deepEqual(seatHumanShoulder(free, skin, surface, joints, measures, half), free);
    assert.equal(reads, 0);
    const crown = seatHumanShoulder(rows, skin, surface, joints, measures, half)[2 * factor]!;
    assert.equal(reads, 1);
    // The inside point is at the joint's depth. It can follow a displaced
    // crest only if the two faces keep their separation about that crest.
    const inner = crown[0]!;
    assert.deepEqual(inner.slice(0, 2), [75, 150]);
    if (!shift) assert.deepEqual(inner, rows[2 * factor]![0]);
    else assert.ok(inner[2] * shift > 0 && Math.abs(inner[2]) < Math.abs(shift), String(inner));
    assert.deepEqual(crown[24 * factor], rows[2 * factor]![24 * factor]);
  }
});

test("the cap meets the seam tangentially where the wall falls short of the arm", () => {
  for (const factor of [1, 2]) {
    const { trunk, rows, joints, body, half } = createHumanTestShoulder(factor);
    const measures = { ...body, biacromialBreadth: 240, axillaryArmCircumference: 2 * Math.PI * half };
    const wall = readHumanShoulderWall(trunk)!;
    const skin = tautHumanShoulder(wall, rows, joints, measures, half)!;
    // The shoulder tapers to the ridge before the deltoid. Move the
    // join across the same point of the arm by a tenth of a millimetre.
    const columns = wall.columns.map((column) => column.map((p) => p.skin));
    const i = 4 * factor;
    const k = 12 * factor;
    const point = rows[i]![k]!;
    const edge = skin.seam(point);
    const over = skin.over(columns);
    const seatAt = (offset: number) => seatHumanShoulder(rows, {
      ...skin, seam: (p) => skin.seam(p) - edge + offset,
    }, columns, joints, measures, half)[i]!;
    const before = seatAt(-0.1);
    const after = seatAt(0.1);
    for (const sign of [1, -1] as const) {
      const j = sign === 1 ? k : 3 * k;
      assert.ok(sign * rows[i]![j]![2] > over(rows[i]![j]!, sign) + 5);
      // The dive through a radius of 15 mm is quadratic at the seam.
      const jump = Math.abs(before[j]![2] - after[j]![2]);
      assert.ok(jump < 0.001, `${sign} at ${factor}: ${jump} mm`);
    }
  }
});

test("the seat uses the measured arm plane and cuts the wall only under a buried root", () => {
  const work = [];
  for (const factor of [1, 2]) {
    const { trunk, rows, joints, body, half } = createHumanTestShoulder(factor);
    const wall = readHumanShoulderWall(trunk)!;
    const input = { ...joints };
    let reads = 0;
    Object.defineProperty(input, "leftLowerArm", {
      get: () => {
        ++reads;
        return joints.leftLowerArm;
      },
    });
    const skin = tautHumanShoulder(wall, rows, input, body, half)!;
    const { columns } = shoulderHumanTrunk(trunk, wall, skin);
    assert.ok(reads > 0);
    const free = rows.slice(-6 * factor);
    for (const source of [free, rows, free]) {
      let walls = 0;
      const observed: tautHumanShoulder.ITaut = {
        ...skin,
        over: (points) => {
          ++walls;
          return skin.over(points);
        },
      };
      reads = 0;
      const result = seatHumanShoulder(source, observed, columns, input, body, half);
      work.push([reads, walls]);
      if (source === free) assert.deepEqual(result, source);
      else {
        assert.deepEqual(result, seat(factor).seated);
        assert.ok(result.some((row, i) => row.some((point, j) => point[2] !== source[i]![j]![2])));
      }
    }
  }
  assert.deepEqual(work, [[0, 0], [0, 1], [0, 0], [0, 0], [0, 1], [0, 0]]);
});

test("the seat reads the height above the axillary tape at most once per point", () => {
  for (const factor of [1, 2]) {
    const { trunk, rows, joints, body, half } = createHumanTestShoulder(factor);
    const wall = readHumanShoulderWall(trunk)!;
    const skin = tautHumanShoulder(wall, rows, joints, body, half)!;
    const { columns } = shoulderHumanTrunk(trunk, wall, skin);
    let count = 0;
    let weights = 0;
    seatHumanShoulder(rows, {
      ...skin,
      plane: (arm, height) => {
        const pit = skin.plane(arm, height);
        assert.deepEqual(pit.normal, [0, -1, 0]);
        return {
          normal: pit.normal,
          get point() {
            ++count;
            return pit.point;
          },
        };
      },
      weight: (point, above) => {
        ++weights;
        assert.equal(above, point[1] - body.axillaHeight);
        return skin.weight(point, above);
      },
    }, columns, joints, body, half);
    assert.ok(count > 0 && count <= rows.length * rows[0]!.length, String(count));
    assert.ok(weights > 0);
  }
});

test("a shared shoulder keeps each arm's own tape", () => {
  const { trunk, rows, joints, body, half } = createHumanTestShoulder();
  const skin = tautHumanShoulder(readHumanShoulderWall(trunk)!, rows, joints, body, half)!;
  const first = skin.plane(joints, body.axillaHeight);
  assert.deepEqual(first.point, [120, 60, 0]);
  assert.deepEqual(skin.plane(joints, 65).point, [120, 65, 0]);
  const other = { ...joints, leftLowerArm: [120, -180, 0.00001] as Point };
  const second = skin.plane(other, body.axillaHeight);
  assert.ok(second.normal[2] > 0 && second.point[2] > 0);
  assert.equal(skin.plane(joints, body.axillaHeight), first);
});

test("the seat turns no face over", () => {
  const normal = (grid: typeof seated, i: number, j: number, di: number, dj: number) =>
    AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(grid[i + di]![j]!, grid[i]![j]!), AutoMovieGeometrySolidVector.sub(grid[i]![(j + dj + 48) % 48]!, grid[i]![j]!));
  for (let i = 0; i < rows.length; ++i) for (let j = 0; j < 48; ++j)
    for (const di of [-1, 1]) for (const dj of [-1, 1])
      if (rows[i + di]) assert.ok(AutoMovieGeometrySolidVector.dot(normal(rows, i, j, di, dj), normal(seated, i, j, di, dj)) > 0, `${rows[i]![j]}`);
});

test("finer rows and columns lay the same shoulder", () => {
  const fine = seat(2).seated;
  seated.forEach((row, i) => row.forEach((point, k) => {
    if (Math.abs(rows[i]![k]![2]) > 30 && skin.weight(point) === 1) assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, fine[2 * i]![2 * k]!)) < 0.5, `${point} and ${fine[2 * i]![2 * k]}`);
  }));
});
