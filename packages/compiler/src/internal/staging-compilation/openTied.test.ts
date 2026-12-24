import type { IAutoMovieResolvedRig, IAutoMovieResolvedStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { openTied } from "./openTied";

const COUNT: number = 6;
const TABLE: IAutoMovieResolvedRig.ITable = { type: "table", leader: 0, follower: 1, rows: Float64Array.of(0, 0, 90, 45) };
const SUM: IAutoMovieResolvedRig.ISum = { type: "sum", coordinates: Int32Array.of(1, 2), factors: Float64Array.of(1, 1), least: -5, most: 5 };
const LATCH: IAutoMovieResolvedRig.ILatch = { type: "latch", locked: 0, by: 3, least: 0, most: 1 };

/** Coordinates of one body whose last one has a single value. */
const staging = (couplings: readonly IAutoMovieResolvedRig.ICoupling[]): IAutoMovieResolvedStaging => ({
  bodies: [{
    rig: { couplings, coordinates: Array.from({ length: COUNT }, (_, index) => ({ least: 0, most: index === COUNT - 1 ? 0 : 90 })) },
  }],
}) as unknown as IAutoMovieResolvedStaging;
const opened = (
  couplings: readonly IAutoMovieResolvedRig.ICoupling[], coordinates: readonly number[], closed: readonly number[] = [],
): readonly number[] =>
  [...openTied(staging(couplings), [{ body: 0, root: false, coordinates: Int32Array.from(coordinates) }], (_, one) => closed.includes(one))[0]!.coordinates];

describe("What opens with a coordinate", (): void => {
  test("a follower opens with its leader and a leader with its follower, however many couplings lie between them", (): void => {
    for (const couplings of [[TABLE, SUM], [SUM, TABLE]])
      for (const one of [0, 1, 2]) assert.deepEqual(opened(couplings, [one]), [0, 1, 2]);
  });

  test("a latch, what is decided otherwise, what has one value and what nothing ties stay as they are", (): void => {
    assert.deepEqual(opened([TABLE, LATCH], [0, 4]), [0, 1, 4]);
    assert.deepEqual(opened([TABLE, SUM], [0], [1]), [0]);
    assert.deepEqual(opened([{ ...TABLE, follower: COUNT - 1 }], [0]), [0]);
    assert.deepEqual(opened([TABLE], []), []);
  });
});
