import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { readHumanArmTrajectoryChanges } from "../solver/readHumanArmTrajectoryChanges";
import type { IHumanArmTrajectoryKnotRates } from "./IHumanArmTrajectoryKnotRates";
import { prepareBoundedHumanArmKnotRates } from "./prepareBoundedHumanArmKnotRates";
import { prepareRetimedHumanArmTrajectory } from "./prepareRetimedHumanArmTrajectory";
import { prepareHumanArmKnotRates } from "./prepareHumanArmKnotRates";
import { prepareReadHumanArmKnotPosition } from "./prepareReadHumanArmKnotPosition";
import type { IHumanArmTrajectoryKnotWeight } from "./IHumanArmTrajectoryKnotWeight";
import { prepareHumanArmKnotWeights } from "./prepareHumanArmKnotWeights";
import { prepareReadHumanArmKnots } from "./prepareReadHumanArmKnots";
import { prepareHumanArmKnotSpan } from "./prepareHumanArmKnotSpan";

/**
 * A six-term basis evaluated on inputs below 50 in scale, with polynomial
 * coefficient magnitude below 200 and a derivative rescaling of at most sixteen
 * on the shortest segment. Thirty-two rounded operations bound the position and
 * derivative comparisons at that scale.
 */
const ROUNDING: number = 32 * 50 * 200 * 16 * Number.EPSILON;

/** Four knots and a 1/30 s frame grid over their span. */
const KNOTS: readonly number[] = [0, 0.3, 0.55, 1];
const GRID: readonly number[] = Array.from(
  { length: 31 },
  (_: unknown, i: number): number => i / 30,
);

/** One arm, two coordinates, at each knot. */
const X: number[][][] = [
  [
    [0, 1],
    [3, 2],
    [5, -1],
    [6, 0],
  ],
];

/**
 * An arm trajectory's knots each carry a position, velocity and acceleration,
 * joined by the minimum-jerk quintic that meets both ends' three
 * (`prepareReadHumanArmKnots`).
 *
 * Scenarios:
 *
 * 1. The trajectory passes through every knot's position, velocity and acceleration
 *    exactly, so it is C2 at each interior knot.
 * 2. The weights reproduce the trajectory exactly: every grid instant is the sum of
 *    its segment's six knot values times their weights, each velocity variable
 *    `span v` and acceleration `span² a`.
 * 3. A grid instant reads only its segment's two knots, so the subproblem on the
 *    knots stays banded.
 * 4. A two-second rest-to-rest unit move at its first quarter evaluates to
 *    0.103515625, 0.52734375 per second and 1.40625 per second squared.
 */
describe("prepareReadHumanArmKnots", () => {
  test("defers the knot factor until a path asks for rates and solves each new path", (): void => {
    let reads: number = 0;
    const times: number[] = [0, 1, 2];
    Object.defineProperty(times, 1, {
      get(): number {
        ++reads;
        return 1;
      },
    });
    const bounded: ReturnType<typeof prepareBoundedHumanArmKnotRates> =
      prepareBoundedHumanArmKnotRates({
        times, n: 3, open: false, free: [[0]], bounds: [[[-10, 10]]],
        rest: [[0]], back: [[0]],
      });
    assert.equal(reads, 0);
    const positive: IHumanArmTrajectoryKnotRates = bounded([[[0], [1], [0]]]);
    const once: number = reads;
    assert.ok(once > 0);
    const negative: IHumanArmTrajectoryKnotRates = bounded([[[0], [-1], [0]]]);
    assert.equal(reads, once);
    assert.ok(positive.accelerations[0]![1]![0]! < 0);
    assert.ok(negative.accelerations[0]![1]![0]! > 0);
  });

  test("retimes both arms together and reads a replacement time map on the same clock", (): void => {
    const read: ReturnType<typeof prepareRetimedHumanArmTrajectory> =
      prepareRetimedHumanArmTrajectory({ times: [5, 6, 7] }, 2);
    const rows: number[][][] = [[[0], [2], [4]], [[10], [6], [0]]];
    const rates: IHumanArmTrajectoryKnotRates = {
      velocities: [[[0], [0], [0]], [[0], [0], [0]]],
      accelerations: [[[0], [0], [0]], [[0], [0], [0]]],
    };
    // The path parameter t²/4 at t=1 is halfway to its first knot.
    const slow: number[][][] = read(rows, {
      success: true, parameter: [0, 0.5, 1], rates,
      timed: {
        times: [0, Math.SQRT2, 2],
        velocities: [0, Math.SQRT2 / 2, 1],
        accelerations: [0.5, 0.5],
      },
    });
    assert.ok(nclose(slow[0]![1]![0]!, 1, ROUNDING));
    assert.ok(nclose(slow[1]![1]![0]!, 8, ROUNDING));
    const direct: number[][][] = read(rows, {
      success: true, parameter: [0, 0.5, 1], rates,
      timed: { times: [0, 1, 2], velocities: [0.5, 0.5, 0.5], accelerations: [0, 0] },
    });
    // A linear time map lands exactly on the original one-coordinate keys.
    assert.equal(direct.length, rows.length);
    for (const [a, arm] of rows.entries()) {
      assert.equal(direct[a]!.length, arm.length);
      for (const [i, row] of arm.entries()) {
        const actual: number[] = direct[a]![i]!;
        assert.equal(actual.length, row.length);
        assert.ok(nclose(actual[0]!, row[0]!, 0));
        if (row[0] === 0) assert.ok(Object.is(actual[0], row[0]));
      }
    }
    assert.notEqual(direct[0]![1], rows[0]![1]);
  });

  test("locates a shuffled grid once while fitting every new set of knot rates", (): void => {
    const grid: number[] = [2, 1, 1.5, -1, 0, 1.5, 3];
    let reads: number = 0;
    Object.defineProperty(grid, 2, {
      get(): number {
        ++reads;
        return 1.5;
      },
    });
    const read: ReturnType<typeof prepareReadHumanArmKnots> =
      prepareReadHumanArmKnots([0, 1, 2], grid);
    const rows: number[][][] = [[[0], [2], [2]], [[0], [2], [2]]];
    const rates: IHumanArmTrajectoryKnotRates = {
      velocities: [[[0], [0], [0]], [[0], [32], [0]]],
      accelerations: [[[0], [0], [0]], [[0], [0], [0]]],
    };
    // The unit-interval quintic with unit initial velocity and all other
    // boundary values zero reaches 5/32 at its midpoint.
    const first: number[][][] = read(rows, rates);
    assert.equal(reads, 1);
    assert.ok(nclose(first[0]![2]![0]!, 2, ROUNDING));
    assert.ok(nclose(first[1]![2]![0]!, 7, ROUNDING));
    assert.notEqual(first[1]![2], first[1]![5]);
    rates.velocities[0]![1]![0] = -32;
    const changed: number[][][] = read(rows, rates);
    assert.equal(reads, 1);
    for (const [i, expected] of [2, 2, -3, 0, 0, -3, 2].entries())
      assert.ok(nclose(changed[0]![i]![0]!, expected, ROUNDING));
    // A rate-only step moves the two samples at 1.5. Changing a sign on
    // the second arm also invalidates that entire two-arm placement.
    assert.deepEqual(readHumanArmTrajectoryChanges(first, changed),
      [false, false, true, false, false, true, false]);
    changed[1]![4]![0] = -0;
    assert.deepEqual(readHumanArmTrajectoryChanges(first, changed),
      [false, false, true, false, true, true, false]);
  });

  test("solves new coordinates on a shared clock without retaining another arm's rates", (): void => {
    const read: ReturnType<typeof prepareReadHumanArmKnots> =
      prepareReadHumanArmKnots(KNOTS, [1, 0.25, 0, 0.55, 0.25]);
    const path: number[][] = [[0], [2], [-1], [1]];
    const reflected: number[][] = path.map((p: number[]): number[] => [4 - p[0]!]);
    const first: number[][][] = read([path, reflected]);
    const swapped: number[][][] = read([reflected, path]);
    // Reflection and translation preserve squared jerk and all endpoint
    // conditions. The unique minimisers therefore sum to four everywhere.
    for (let i: number = 0; i < 5; ++i) {
      const x: number = first[0]![i]![0]!;
      assert.ok(nclose(first[1]![i]![0]!, 4 - x, ROUNDING));
      assert.ok(nclose(swapped[0]![i]![0]!, 4 - x, ROUNDING));
      assert.ok(nclose(swapped[1]![i]![0]!, x, ROUNDING));
    }
    assert.ok(nclose(first[0]![3]![0]!, -1, ROUNDING));
    assert.ok(nclose(first[0]![1]![0]!, first[0]![4]![0]!, ROUNDING));
  });

  test("joins knots by the quintic meeting both ends' position, velocity and acceleration", () => {
    const rates: IHumanArmTrajectoryKnotRates =
      prepareHumanArmKnotRates(KNOTS)(X);
    const sample = prepareReadHumanArmKnotPosition(
      KNOTS,
      X[0]!,
      rates.velocities[0]!,
      rates.accelerations[0]!,
    );
    assert.ok(KNOTS.every((t: number, k: number): boolean => {
        const [p, v, a] = sample(t);
        return [0, 1].every(
          (d: number): boolean =>
            nclose(p[d]!, X[0]![k]![d]!, ROUNDING) &&
            nclose(v[d]!, rates.velocities[0]![k]![d]!, ROUNDING) &&
            nclose(a[d]!, rates.accelerations[0]![k]![d]!, ROUNDING),
        );
      }), "through each knot's three values");
  
    const weights: IHumanArmTrajectoryKnotWeight[][] = GRID.map(
      prepareHumanArmKnotWeights(KNOTS),
    );
    const read: number[][] = prepareReadHumanArmKnots(KNOTS, GRID)(
      X,
      rates,
    )[0]!;
    const span = prepareHumanArmKnotSpan(KNOTS);
    function value(w: IHumanArmTrajectoryKnotWeight, d: number): number {
      const s: number = span(w.knot);
      return w.block === 0
        ? X[0]![w.knot]![d]!
        : w.block === 1
          ? s * rates.velocities[0]![w.knot]![d]!
          : s * s * rates.accelerations[0]![w.knot]![d]!;
    }
    assert.ok(GRID.every((_: number, g: number): boolean =>
        [0, 1].every((d: number): boolean =>
          nclose(
            weights[g]!.reduce(
              (sum: number, w: IHumanArmTrajectoryKnotWeight): number =>
                sum + w.weight * value(w, d),
              0,
            ),
            read[g]![d]!,
            ROUNDING,
          ),
        ),
      ), "the weights reproduce the trajectory");
    assert.ok(weights.every((row: IHumanArmTrajectoryKnotWeight[]): boolean => {
        const knots: number[] = row.map(
          (w: IHumanArmTrajectoryKnotWeight): number => w.knot,
        );
        return Math.max(...knots) - Math.min(...knots) <= 1;
      }), "two knots an instant");
    const [position, velocity, acceleration]: [number[], number[], number[]] =
      prepareReadHumanArmKnotPosition(
        [0, 2],
        [[0], [1]],
        [[0], [0]],
        [[0], [0]],
      )(0.5);
    assert.ok(nclose(position[0]!, 0.103515625, ROUNDING) &&
        nclose(velocity[0]!, 0.52734375, ROUNDING) &&
        nclose(acceleration[0]!, 1.40625, ROUNDING), "the closed-form minimum-jerk quarter point");
  });
});
