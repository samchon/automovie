import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { sinkHumanFloor } from "./sinkHumanFloor";

/** A thigh of 90 mm round an upright bone at 85, from a seat at 830 mm. */
const RADIUS: number = 90;
const BONE: number = 85;
const SEAT: number = 830;
const CLEAR: number = 7;
/** Radius with which the assembly joins the trunk and the leg. */
const JOIN: number = 0.1836 * RADIUS;
const tube: Parameters<typeof sinkHumanFloor>[0] = {
  girdle: RADIUS,
  reach: { from: -0.1, root: 0.05, to: 2, depth: 1 },
  frame: (place) => ({ origin: [BONE, 850 - 400 * place, 0], along: [0, -1, 0], front: [0, 0, 1], side: [-1, 0, 0] }),
  at: (place, turn) => {
    const angle: number = turn * Math.PI / 180;
    return [BONE - RADIUS * AutoMovieGeometryMath.cos(angle), 850 - 400 * place, RADIUS * AutoMovieGeometryMath.sin(angle)];
  },
};
const sink = sinkHumanFloor(tube, CLEAR);

/** Skin of the trunk below the seat: an ellipse that holds the thigh from the middle to the outer side. */
const trunkAt = (height: number): AutoMovieVector3Tuple[] => Array.from({ length: 37 }, (_, i) => {
  const angle: number = (-90 + 5 * i) * Math.PI / 180;
  return [(BONE + RADIUS) * AutoMovieGeometryMath.cos(angle), height, RADIUS * AutoMovieGeometryMath.sin(angle)];
});
const depthOf = ([x, , z]: AutoMovieVector3Tuple): number => RADIUS - AutoMovieGeometryMath.hypot(x - BONE, z);

test("the trunk keeps its skin down to the seat and leaves it there without an edge", (): void => {
  for (const height of [SEAT, SEAT + 20]) for (const point of trunkAt(height)) assert.equal(sink(point), point);
  for (const point of trunkAt(SEAT - 1)) {
    const moved: AutoMovieVector3Tuple = sink(point);
    assert.ok(AutoMovieGeometryMath.hypot(moved[0] - point[0], moved[2] - point[2]) < 0.1, moved.join());
  }
});

test("beside the middle the trunk ends deeper in the thigh than two joins", (): void => {
  for (const height of [SEAT - 0.48 * RADIUS, SEAT - 60]) {
    const beside = trunkAt(height).filter(([x]) => x > 2 * (CLEAR + JOIN));
    assert.ok(beside.length > 20);
    for (const point of beside) {
      const depth: number = depthOf(sink(point));
      assert.ok(depth > 2 * JOIN && depth < 2.5 * JOIN, `${depth} for ${JOIN} at ${point.join()}`);
    }
  }
});

test("the floor between the thighs keeps its line, and no point passes its neighbour", (): void => {
  for (const height of [SEAT - 10, SEAT - 25, SEAT - 60]) {
    const bare: AutoMovieVector3Tuple[] = trunkAt(height);
    const moved: AutoMovieVector3Tuple[] = bare.map(sink);
    for (const [i, point] of bare.entries()) if (point[0] <= CLEAR + JOIN) assert.equal(moved[i], point);
    for (let i: number = 1; i < moved.length; ++i) {
      assert.equal(moved[i]![1], height);
      const [before, turn] = [moved[i - 1]!, moved[i]!].map(([x, , z]) => AutoMovieGeometryMath.atan2(z, x));
      assert.ok(turn! > before!, `${moved[i - 1]!.join()} and ${moved[i]!.join()}`);
      if (i < 19) assert.ok(moved[i]![0] > moved[i - 1]![0], `${moved[i - 1]!.join()} and ${moved[i]!.join()}`);
    }
  }
});

test("a skin that already lies deeper stays where it is", (): void => {
  const point: AutoMovieVector3Tuple = [100, SEAT - 60, 20];
  assert.equal(sink(point), point);
});

test.each([4, 8])("the floor reads each thigh bearing once at each of %d levels", (count): void => {
  const reads: number[] = [];
  const measured = sinkHumanFloor({
    ...tube,
    at(place, turn) {
      reads.push(turn);
      return tube.at(place, turn);
    },
  }, CLEAR);
  const top = trunkAt(SEAT);
  assert.deepEqual(top.map(measured), top);
  assert.equal(reads.length, 0);
  for (let i: number = 1; i <= count; ++i) {
    const row = trunkAt(SEAT - i * 5);
    const expected = row.map(sink);
    assert.deepEqual(row.map(measured), expected);
    assert.deepEqual(row.slice().reverse().map(measured).reverse(), expected);
    // The ring contains zero degrees but misses 90. Reading both
    // separately used to take 44 calls and visit zero twice.
    assert.equal(reads.length, 43 * i);
    assert.equal(new Set(reads.slice(-43)).size, 43);
  }
});

test("the floor follows only the overhang beyond the foremost thigh column", (): void => {
  const height: number = SEAT - 2 * JOIN;
  const bare: AutoMovieVector3Tuple = [0, height, RADIUS + 10];
  const led: AutoMovieVector3Tuple = sink(bare);
  assert.equal(led[0], 0);
  assert.equal(led[1], height);
  assert.ok(led[2] > RADIUS && led[2] < RADIUS + 5, led.join());
  const full = sinkHumanFloor({
    ...tube,
    at(place, turn) {
      const point = tube.at(place, turn);
      return turn === 60 ? [point[0], point[1], bare[2]] : point;
    },
  }, CLEAR);
  assert.equal(full(bare), bare);
});

test.each([4, 8])("the buried end leaves the middle of the floor alone at %d levels", (count) => {
  // The end points up. Below the seat it closes inside the trunk.
  let reads = 0;
  const close = sinkHumanFloor({
    ...tube,
    reach: { ...tube.reach, root: 0 },
    frame: (p) => ({ ...tube.frame(p), origin: [BONE, SEAT + 400 * p, 0], along: [0, 1, 0] }),
    at(p, turn) {
      ++reads;
      const [x, , z] = tube.at(p, turn);
      return [x, SEAT + 400 * p, z];
    },
  }, CLEAR);
  for (let i = count; i > 0; --i) {
    const height = SEAT - 4 * i;
    for (const x of [0, CLEAR, CLEAR + JOIN]) {
      const point: AutoMovieVector3Tuple = [x, height, RADIUS + 10];
      assert.equal(close(point), point);
    }
    assert.equal(reads, 43 * (count - i));
    // The same end must still sink into the leg outside the floor.
    for (const z of [0, 10]) {
      const x = BONE + RADIUS;
      assert.ok(close([x, height, z])[0] < x);
    }
    assert.equal(reads, 43 * (count - i + 1));
  }
});
