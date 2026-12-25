import type { IAutoMovieResolvedRig, IAutoMovieRigJointBall } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createRigOfJoint } from "../test/createRigOfJoint";
import type { IRigFollow } from "./IRigFollow";
import type { IRigFollowBounds } from "./IRigFollowBounds";
import type { RigCoupling } from "./RigCoupling";
import { boundsOf } from "./boundsOf";
import { followerOf } from "./followerOf";
import { followersOf } from "./followersOf";
import { leadersOf } from "./leadersOf";

const near = (actual: number, expected: number, tolerance: number = 1e-6): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);

const freedom = { range: null, rest: 0 };
const ball: IAutoMovieRigJointBall = { type: "ball", axis: { x: 0, y: 0, z: 1 }, side: { x: 1, y: 0, z: 0 }, x: freedom, y: freedom, twist: freedom };
/** A ball and two channels, as numbers 0 to 4. */
const rig: IAutoMovieResolvedRig = createRigOfJoint(ball, [{ motion: "swing-x" }, { motion: "swing-y" }, { motion: "twist" }], [{}, {}]);

const table: RigCoupling = { type: "table", leader: 0, follower: 3, rows: Float64Array.of(-10, 4, 0, 0, 20, 10, 50, 10) };
const sum: RigCoupling = { type: "sum", coordinates: Int32Array.of(0, 1, 3), factors: Float64Array.of(2, -1, 4), least: 8, most: 8 };
const rod: IAutoMovieResolvedRig.IRod = { type: "rod", leader: 0, follower: 3, crank: 0.05, rod: 0.16, offset: 0.02, dead: 30 };
const swing: RigCoupling = { type: "swing", ball: 0, from: ball.axis, follower: 3, rows: Float64Array.of(0, 0, 10, 0, 90, 16, 180, 16) };

const follow = (coupling: RigCoupling, follower: number, values: readonly number[], step: readonly number[] | null = null): IRigFollow => {
  const read: IRigFollow | null = followerOf(rig, coupling, follower, values, step);
  assert.ok(read !== null);
  return read;
};

describe("What follows what", (): void => {
  test("a table and a rod lead from one coordinate, a ball from two, and a sum from all but the one that is asked", (): void => {
    assert.deepEqual([table, rod, swing].map((one) => followersOf(one)), [[3], [3], [3]]);
    assert.deepEqual([table, rod, swing].map((one) => leadersOf(one, 3)), [[0], [0], [0, 1]]);
    assert.deepEqual(followersOf(sum), [0, 1, 3]);
    assert.deepEqual(leadersOf(sum, 1), [0, 3]);
    assert.deepEqual(followersOf({ ...sum, most: 9 }), []);
    assert.equal(followerOf(rig, table, 0, [0, 0, 0, 0, 0]), null);
  });

  test("a coordinate that a sum reads through a table or as a factor leads it alone", (): void => {
    const cross: RigCoupling = { ...sum, factors: Float64Array.of(1, 1, 1), tables: [{ rows: Float64Array.of(0, 1, 180, -1), repeats: false }, null, null], times: Int32Array.of(4, -1, -1) };
    assert.deepEqual(followersOf(cross), [1, 3]);
    assert.deepEqual(leadersOf(cross, 3), [0, 1, 4]);
    // At 45 the table gives 0.5, and the fourth coordinate takes it six times.
    const { value, slopes } = follow(cross, 3, [45, 2, 0, 0, 6]);
    near(value, 8 - 2 - 3);
    near(slopes.find(({ leader }) => leader === 0)!.growing, 6 / 90);
    near(slopes.find(({ leader }) => leader === 4)!.growing, -0.5);
  });

  test("a table that repeats adds its gain with every round, both ways", (): void => {
    const belt: RigCoupling = { type: "table", leader: 0, follower: 3, rows: Float64Array.of(0, 0, 90, 0, 360, 0.4), repeats: true };
    for (const round of [-3, 0, 5]) {
      near(follow(belt, 3, [45 + 360 * round, 0, 0, 0, 0]).value, 0.4 * round);
      near(follow(belt, 3, [225 + 360 * round, 0, 0, 0, 0]).value, 0.4 * round + 0.2);
      const seam: IRigFollow.ISlope = follow(belt, 3, [360 * round, 0, 0, 0, 0]).slopes[0]!;
      near(seam.falling, 0.4 / 270);
      assert.equal(seam.growing, 0);
    }
  });

  test("a sum with one value is met by whichever term follows", (): void => {
    const values: number[] = [3, -7, 0, 0.5, 0];
    for (const follower of followersOf(sum)) {
      const met: number[] = values.slice();
      met[follower] = follow(sum, follower, values).value;
      near(2 * met[0]! - met[1]! + 4 * met[3]!, 8);
    }
  });

  test("a table has two slopes at a row and none beyond its ends", (): void => {
    assert.deepEqual(follow(table, 3, [10, 0, 0, 0, 0]), { value: 5, slopes: [{ leader: 0, falling: 0.5, growing: 0.5 }] });
    assert.deepEqual(follow(table, 3, [0, 0, 0, 0, 0]), { value: 0, slopes: [{ leader: 0, falling: -0.4, growing: 0.5 }] });
    assert.deepEqual(follow(table, 3, [-10, 0, 0, 0, 0]).slopes, [{ leader: 0, falling: 0, growing: -0.4 }]);
    assert.deepEqual(follow(table, 3, [1e300, 0, 0, 0, 0]), { value: 10, slopes: [{ leader: 0, falling: 0, growing: 0 }] });
  });

  test("a rod ends where the lengths of crank and rod say, and stands still at both dead centres", (): void => {
    const slide = (value: number): IRigFollow => follow(rod, 3, [value, 0, 0, 0, 0]);
    near(slide(30).value, 0, 1e-12);
    near(slide(30).slopes[0]!.growing, 0, 1e-12);
    // Both ends of the way lie where crank and rod are in one line, added and subtracted.
    const far: number = Math.sqrt(0.21 ** 2 - 0.02 ** 2), close: number = Math.sqrt(0.11 ** 2 - 0.02 ** 2);
    const inner: number = 30 + ((Math.PI + Math.asin(0.02 / 0.11) - Math.asin(0.02 / 0.21)) * 180) / Math.PI;
    near(slide(inner).value, close - far, 1e-12);
    near(slide(inner).slopes[0]!.growing, 0, 1e-12);
    for (let turn: number = 0; turn < 360; turn += 7) {
      const angle: number = (turn * Math.PI) / 180 + Math.asin(0.02 / 0.21);
      // The end of the crank and that of the rod are one rod apart, whatever the angle.
      const end: number = slide(30 + turn).value + far;
      near(Math.hypot(end - 0.05 * Math.cos(angle), 0.02 - 0.05 * Math.sin(angle)), 0.16, 1e-12);
    }
  });

  test("a follower of a ball reads the angle of its axis, whichever way it swings", (): void => {
    for (const degree of [0, 40, 130, 250]) {
      const [x, y] = [50 * Math.cos((degree * Math.PI) / 180), 50 * Math.sin((degree * Math.PI) / 180)];
      const { value, slopes } = follow(swing, 3, [x, y, 77, 0, 0]);
      near(value, 8);
      near(slopes[0]!.growing, (0.2 * x) / 50);
      near(slopes[1]!.growing, (0.2 * y) / 50);
    }
  });

  test("where the angle is 0 the slope is that along the step, and nothing without one", (): void => {
    const steep: RigCoupling = { ...swing, rows: Float64Array.of(0, 0, 90, 45) };
    const still: readonly number[] = [0, 0, 0, 0, 0];
    assert.ok(follow(steep, 3, still).slopes.every(({ growing }) => growing === 0));
    const step: readonly number[] = [3, -4, 0, 0, 0];
    const change: number = follow(steep, 3, still, step).slopes.reduce((all, { leader, growing }) => all + growing * step[leader]!, 0);
    near(change, 2.5);
    near(follow(steep, 3, step).value, 2.5);
  });

  test("each slope is the change of the value itself", (): void => {
    const STEP: number = 1e-3;
    const leaning: RigCoupling = { ...swing, from: { x: 0.6, y: 0, z: 0.8 } };
    for (const coupling of [table, sum, rod, swing, leaning])
      for (const values of [[12, 5, 0, 0, 0], [-4, -61, 0, 2, 0], [44, 33, 0, 0, 0]])
        for (const { leader, falling, growing } of follow(coupling, 3, values).slopes) {
          const at = (change: number): number => follow(coupling, 3, values.map((value, index) => (index === leader ? value + change : value))).value;
          assert.equal(falling, growing);
          near(growing, (at(STEP) - at(-STEP)) / (2 * STEP));
        }
  });
});

describe("What a follower can be over a box", (): void => {
  const bound = (coupling: RigCoupling, from: readonly number[], to: readonly number[]): IRigFollowBounds => {
    const read: IRigFollowBounds | null = boundsOf(rig, coupling, 3, from, to);
    assert.ok(read !== null);
    return read;
  };

  test("no value in the box lies outside, and for one leader both ends are reached", (): void => {
    for (const coupling of [table, sum, rod, swing])
      for (const [from, to] of [[[-15, -20, 0, 0, 0], [30, 35, 0, 0, 0]], [[60, 10, 0, 0, 0], [250, 11, 0, 0, 0]], [[-400, 0, 0, 0, 0], [500, 0, 0, 0, 0]]] as const) {
        const { least, most } = bound(coupling, from, to);
        const seen: number[] = [];
        for (let i: number = 0; i <= 400; ++i)
          for (let j: number = 0; j <= 4; ++j)
            seen.push(follow(coupling, 3, [from[0] + ((to[0] - from[0]) * i) / 400, from[1] + ((to[1] - from[1]) * j) / 4, 0, 0, 0]).value);
        assert.ok(Math.min(...seen) >= least - 1e-9 && Math.max(...seen) <= most + 1e-9);
        if (coupling.type === "swing") continue;
        // The samples miss the highest place by less than one step of the way.
        const step: number = (4 * bound(coupling, from, to).leaders[0]!.steepest * (to[0] - from[0])) / 400;
        assert.ok(Math.min(...seen) <= least + step && Math.max(...seen) >= most - step);
      }
  });

  test("the way counts what is passed twice, and a crank that goes round passes its whole stroke twice a turn", (): void => {
    near(bound(table, [-10, 0, 0, 0, 0], [20, 0, 0, 0, 0]).leaders[0]!.way, 14);
    const { least, most, leaders } = bound(rod, [0, 0, 0, 0, 0], [720, 0, 0, 0, 0]);
    near(leaders[0]!.way, 4 * (most - least));
    near(most, 0);
    assert.equal(bound(rod, [30, 0, 0, 0, 0], [30, 0, 0, 0, 0]).leaders[0]!.way, 0);
  });

  test("a table that repeats is bounded over many rounds, and has no end where its leader has none", (): void => {
    const cam: RigCoupling = { type: "table", leader: 0, follower: 3, rows: Float64Array.of(0, 0, 180, 2, 360, 0), repeats: true };
    const { least, most, leaders } = bound(cam, [90, 0, 0, 0, 0], [810, 0, 0, 0, 0]);
    assert.deepEqual([least, most], [0, 2]);
    near(leaders[0]!.way, 8);
    const [from, to]: readonly [number[], number[]] = [[-Infinity, 0, 0, 0, 0], [Infinity, 0, 0, 0, 0]];
    assert.deepEqual([bound(cam, from, to).least, bound(cam, from, to).most], [0, 2]);
    const belt: RigCoupling = { ...cam, rows: Float64Array.of(0, 0, 180, -1, 360, 4) };
    assert.deepEqual([bound(belt, [0, 0, 0, 0, 0], to).least, bound(belt, [0, 0, 0, 0, 0], to).most], [-1, Infinity]);
    assert.deepEqual([bound(belt, from, [0, 0, 0, 0, 0]).least, bound(belt, from, [0, 0, 0, 0, 0]).most], [-Infinity, 0]);
  });

  test("a product of two coordinates stays within its bounds", (): void => {
    const cross: RigCoupling = { ...sum, factors: Float64Array.of(1, 1, 1), times: Int32Array.of(4, -1, -1) };
    const { least, most } = bound(cross, [-2, 0, 0, 0, -3], [5, 0, 0, 0, 1]);
    // The product goes from -15 to 6, and it is taken from 8.
    assert.deepEqual([least, most], [2, 23]);
  });

  test("a term without a share leaves the bounds finite where its coordinate has no end", (): void => {
    const open: RigCoupling = { ...sum, factors: Float64Array.of(0, 1, 2) };
    const { least, most } = bound(open, [-Infinity, 0, 0, 0, 0], [Infinity, 4, 0, 0, 0]);
    assert.deepEqual([least, most], [2, 4]);
  });
});
