import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareFixedMotionTrajectoryRead } from "./prepareFixedMotionTrajectoryRead";

/** States whose element reads are counted, as stacked agent blocks. */
function countedStates(rows: number[][]): {
  xs: number[][];
  reads: () => number;
  reset: () => void;
} {
  let reads: number = 0;
  const xs: number[][] = rows.map(
    (row: number[]): number[] =>
      new Proxy(row, {
        get(target: number[], key: string | symbol, receiver: unknown) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      }),
  );
  return {
    xs,
    reads: (): number => reads,
    reset: (): void => {
      reads = 0;
    },
  };
}

/** Two knots per second of x = t² per component, with exact rates 2t. */
function parabolas(width: number): {
  times: number[];
  rows: number[][];
  ks: IAutoMovieIntegrateMotionTrajectory.IRate[];
} {
  const times: number[] = [0, 0.5, 1, 1.5, 2];
  return {
    times,
    rows: times.map((t: number): number[] =>
      Array.from({ length: width }, (_: unknown, i: number): number => (i + 1) * t * t),
    ),
    ks: times.map(
      (t: number): IAutoMovieIntegrateMotionTrajectory.IRate => ({
        dx: Array.from({ length: width }, (_: unknown, i: number): number => (i + 1) * 2 * t),
      }),
    ),
  };
}

describe("prepareFixedMotionTrajectoryRead", () => {
  test("reproduces a quadratic exactly between knots", () => {
    const { times, rows, ks } = parabolas(2);
    const trajectory = prepareFixedMotionTrajectoryRead({
      start: 0,
      end: 2,
      h: 0.5,
      times,
      xs: rows,
      qs: times.map((): null => null),
      ks,
      oriented: false,
    });
    // A cubic Hermite with exact end rates reproduces t² exactly.
    assert.deepEqual(trajectory.at(0.75).x, [0.5625, 1.125]);
    assert.deepEqual(trajectory.at(1.25).x, [1.5625, 3.125]);
    assert.equal(trajectory.at(1.25).q, null);
    assert.equal(trajectory.knots, 5);
  });

  test("slices one block with the values the whole state holds", () => {
    const { times, rows, ks } = parabolas(8);
    const trajectory = prepareFixedMotionTrajectoryRead({
      start: 0,
      end: 2,
      h: 0.5,
      times,
      xs: rows,
      qs: times.map((): null => null),
      ks,
      oriented: false,
    });
    const block = trajectory.slice(4, 4);
    for (const t of [-1, 0, 0.3, 0.5, 1.7, 2, 3])
      assert.deepEqual(block(t), trajectory.at(t).x.slice(4, 8));
  });

  test("reads only the sliced block's knot states while sampling", () => {
    const { times, rows, ks } = parabolas(8);
    const counted = countedStates(rows);
    const trajectory = prepareFixedMotionTrajectoryRead({
      start: 0,
      end: 2,
      h: 0.5,
      times,
      xs: counted.xs,
      qs: times.map((): null => null),
      ks,
      oriented: false,
    });
    const block = trajectory.slice(4, 4);
    counted.reset();
    for (const t of [1.7, 0.3, 1.7, 1.1]) block(t);
    // Four interior reads, each of four components at two knots. Reading the
    // whole state and slicing it, the path the crowd took before, read 16 per
    // sample: 64.
    assert.equal(counted.reads(), 32);
    counted.reset();
    for (const t of [1.7, 0.3, 1.7, 1.1]) trajectory.at(t).x.slice(4, 8);
    assert.equal(counted.reads(), 64);
  });
});
