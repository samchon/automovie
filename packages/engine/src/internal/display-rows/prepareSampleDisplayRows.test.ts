import type { IAutoMovieDisplayRows } from "@automovie/interface";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSampleDisplayRows } from "./prepareSampleDisplayRows";

// A root-only performer, two sub-samples a frame at 10 fps from second 1:
// instants 1, 1.05, 1.1, 1.15.
function rows(values: readonly number[]): IAutoMovieDisplayRows {
  return {
    rate: 10,
    start: 1,
    frames: 2,
    offsets: Float64Array.of(0, 0.5),
    order: [],
    values: Float64Array.from(values),
  };
}

const HALF: number = Math.SQRT1_2;
// Row lanes: [tx, ty, tz, a, qx, qy, qz, qw].
const ROWS: IAutoMovieDisplayRows = rows([
  ...[0, 0, 0, 0, 0, 0, 0, 2],
  ...[1, 2, 3, 0.5, 0, 0, 0, 1],
  ...[2, 2, 3, 0.5, 0, 0, HALF, HALF],
  ...[4, 0, 0, 0, 0, 0, -HALF, -HALF],
]);

function read(t: number, source: IAutoMovieDisplayRows = ROWS): number[] {
  const output: Float64Array = new Float64Array(8);
  prepareSampleDisplayRows(source)(t, output);
  return [...output];
}

describe("prepareSampleDisplayRows", () => {
  test("copies an instant's rows exactly on its second", () => {
    assert.deepStrictEqual(read(1), [0, 0, 0, 0, 0, 0, 0, 2]);
    assert.deepStrictEqual(read(1.1), [2, 2, 3, 0.5, 0, 0, HALF, HALF]);
    assert.deepStrictEqual(read((0 + 0.5) / 10 + 1), [1, 2, 3, 0.5, 0, 0, 0, 1]);
  });

  test("holds the end instants outside the clock", () => {
    assert.deepStrictEqual(read(0), read(1));
    assert.deepStrictEqual(read(9), [4, 0, 0, 0, 0, 0, -HALF, -HALF]);
  });

  test("lerps translations and nlerps rotations between instants", () => {
    const t0: number = (0 + 0.5) / 10 + 1;
    const t1: number = 1 / 10 + 1;
    const t: number = (t0 + t1) / 2;
    const u: number = (t - t0) / (t1 - t0);
    const [x, y, z, a, qx, qy, qz, qw] = read(t);
    assert.deepStrictEqual([x, y, z, a], [(2 - 1) * u + 1, 2, 3, 0.5]);
    // Halfway between the identity and a quarter turn about +Z: an eighth, to
    // the rounding of u on the placed clock.
    assert.deepStrictEqual([qx, qy], [0, 0]);
    assert.ok(Math.abs(qz! - Math.sin(Math.PI / 8)) <= 1e-14, `qz ${qz}`);
    assert.ok(Math.abs(qw! - Math.cos(Math.PI / 8)) <= 1e-14, `qw ${qw}`);
  });

  test("blends toward the nearer sign of an opposed rotation", () => {
    // The last row stores the same quarter turn negated; the blend between the
    // two keeps that turn.
    const [, , , , qx, qy, qz, qw] = read((1.1 + 1.15) / 2);
    assert.deepStrictEqual([qx, qy, qz, qw], [0, 0, HALF, HALF]);
  });

  test("reads no clock field after preparation", () => {
    let reads: number = 0;
    const clock = ROWS;
    const counted: IAutoMovieDisplayRows = {
      get rate(): number {
        ++reads;
        return clock.rate;
      },
      get start(): number {
        ++reads;
        return clock.start;
      },
      frames: clock.frames,
      get offsets(): Float64Array {
        ++reads;
        return clock.offsets;
      },
      order: clock.order,
      values: clock.values,
    };
    const sample = prepareSampleDisplayRows(counted);
    reads = 0;
    const seconds: number[] = [1, 1.02, 1.07, 1.1, 1.12, 1.15, 2];
    const output: Float64Array = new Float64Array(8);
    // Repeated, reversed and interleaved reads.
    for (const t of [...seconds, ...seconds.slice().reverse(), 1.12, 1, 1.07])
      sample(t, output);
    assert.equal(reads, 0);
  });

  test("reads a single instant at every second", () => {
    const single: IAutoMovieDisplayRows = { ...rows([5, 6, 7, 0, 0, 0, 0, 1]), frames: 1, offsets: Float64Array.of(0) };
    assert.deepStrictEqual(read(-3, single), [5, 6, 7, 0, 0, 0, 0, 1]);
    assert.deepStrictEqual(read(1e9, single), [5, 6, 7, 0, 0, 0, 0, 1]);
  });
});
