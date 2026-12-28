import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigJointBall,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createRigOfJoint } from "../test/createRigOfJoint";
import type { INextTieChange } from "./INextTieChange";
import type { ITieState } from "./ITieState";
import type { RigCoupling } from "./RigCoupling";
import type { RigTie } from "./RigTie";
import { carryTies } from "./carryTies";
import { engageTies } from "./engageTies";
import { followersOf } from "./followersOf";
import { nextTieChange } from "./nextTieChange";
import { slackOf } from "./slackOf";

const freedom = { range: null, rest: 0 };
const ball: IAutoMovieRigJointBall = {
  type: "ball",
  axis: { x: 0, y: 0, z: 1 },
  side: { x: 1, y: 0, z: 0 },
  x: freedom,
  y: freedom,
  twist: freedom,
};

const rigOf = (...couplings: readonly RigCoupling[]): IAutoMovieResolvedRig => ({
  ...createRigOfJoint(
    ball,
    [{ motion: "swing-x" }, { motion: "swing-y" }, { motion: "twist" }],
    [{}, {}],
  ),
  couplings,
});

/** Carry the states of one coupling through values at successive instants. */
const walk = (
  coupling: RigCoupling,
  instants: readonly (readonly number[])[],
): readonly ITieState[] => {
  let before: readonly ITieState[] | null = null;
  return instants.map((values): ITieState => {
    before = carryTies(rigOf(coupling), before, values);
    return before[0]!;
  });
};

/** The least and the greatest value of the sum that a coupling has become. */
const boundsWith = (
  coupling: RigCoupling,
  state: ITieState,
): readonly [number, number] => {
  const engaged: RigCoupling = engageTies(rigOf(coupling), [state]).couplings[0]!;
  assert.ok(engaged.type === "sum");
  return [engaged.least, engaged.most];
};

/** The coordinate 0 is held at what it is found while the coordinate 1 lies outside of 5 to 9. */
const lock: RigTie = {
  type: "sum",
  coordinates: Int32Array.of(0),
  factors: Float64Array.of(1),
  least: 0,
  most: 0,
  engaged: true,
  while: [{ coordinate: 1, least: 5, most: 9, outside: true }],
};

/** The coordinate 0 goes ahead of twice the coordinate 1 and never falls back behind it. */
const wheel: RigTie = {
  type: "sum",
  coordinates: Int32Array.of(0, 1),
  factors: Float64Array.of(1, -2),
  least: -Infinity,
  most: Infinity,
  oneWay: { sign: 1, pitch: 0 },
};

describe("What a tie remembers", (): void => {
  test("a lock holds what it finds, lets go, and holds what it finds the next time", (): void => {
    const states: readonly ITieState[] = walk(lock, [
      [3, 0, 0, 0, 0],
      [3, 4, 0, 0, 0],
      [3, 5, 0, 0, 0],
      [11, 9, 0, 0, 0],
      [11, 10, 0, 0, 0],
    ]);
    assert.deepEqual(states.map(({ engaged }) => engaged), [true, true, false, false, true]);
    assert.deepEqual(boundsWith(lock, states[1]!), [3, 3]);
    assert.deepEqual(boundsWith(lock, states[2]!), [-Infinity, Infinity]);
    assert.deepEqual(boundsWith(lock, states[4]!), [11, 11]);
  });

  test("a latch is that lock in its short form", (): void => {
    const latch: RigCoupling = { type: "latch", locked: 0, by: 1, least: 5, most: 9 };
    const instants: readonly (readonly number[])[] = [[3, 4, 0, 0, 0], [4, 7, 0, 0, 0], [5, 12, 0, 0, 0]];
    const states: readonly ITieState[] = walk(latch, instants);
    assert.deepEqual(states, walk(lock, instants));
    assert.deepEqual(states.map((state) => boundsWith(latch, state)), [[3, 3], [-Infinity, Infinity], [5, 5]]);
  });

  test("a condition that is missed by the allowance is met", (): void => {
    const rig: IAutoMovieResolvedRig = rigOf(lock);
    const values: readonly number[] = [0, 4.99, 0, 0, 0];
    assert.equal(carryTies(rig, null, values)[0]!.engaged, true);
    assert.equal(carryTies(rig, null, values, [0, 0.02, 0, 0, 0])[0]!.engaged, false);
  });

  test("what one way has gained is kept, and the leader takes it along from there", (): void => {
    const states: readonly ITieState[] = walk(wheel, [
      [0, 0, 0, 0, 0],
      [30, 5, 0, 0, 0],
      [30, 10, 0, 0, 0],
    ]);
    assert.deepEqual(states.map(({ caught }) => caught), [0, 20, 20]);
    assert.deepEqual(boundsWith(wheel, states[2]!), [20, Infinity]);
  });

  test("a pitch gives back what lies behind the last tooth, whichever way it goes", (): void => {
    const instants: readonly (readonly number[])[] = [0, 11, 14.9, 10.2].map((one) => [one, 0, 0, 0, 0]);
    const ratchet: RigCoupling = { ...wheel, oneWay: { sign: 1, pitch: 5 } };
    assert.deepEqual(walk(ratchet, instants).map(({ caught }) => caught), [0, 10, 10, 10]);
    const back: RigCoupling = { ...wheel, oneWay: { sign: -1, pitch: 5 } };
    const turned: readonly (readonly number[])[] = instants.map((values) => values.map((one) => -one));
    assert.deepEqual(walk(back, turned).map(({ caught }) => caught! + 0), [0, -10, -10, -10]);
  });

  test("a table that finds its begin keeps the difference, and one that is off leads nothing", (): void => {
    const gear: RigCoupling = {
      type: "table",
      leader: 1,
      follower: 0,
      rows: Float64Array.of(0, 0, 360, 720),
      repeats: true,
      engaged: true,
      while: [{ coordinate: 3, least: 1, most: 1 }],
    };
    const [off, on] = walk(gear, [[7, 100, 0, 0, 0], [7, 100, 0, 1, 0]]);
    assert.deepEqual(followersOf(engageTies(rigOf(gear), [off!]).couplings[0]!), []);
    const engaged: RigCoupling = engageTies(rigOf(gear), [on!]).couplings[0]!;
    assert.deepEqual(followersOf(engaged), [0]);
    assert.ok(engaged.type === "sum" && engaged.least === engaged.most);
    // The slack that is asked for is met where the follower has gone twice the way of its leader.
    assert.ok(Math.abs(slackOf(rigOf(gear), engaged, [27, 110, 0, 1, 0]).value - engaged.least) < 1e-9);
  });

  test("a crank that drives its slide one way is met by a table within its stated error", (): void => {
    const rod: IAutoMovieResolvedRig.IRod = { type: "rod", leader: 1, follower: 0, crank: 0.05, rod: 0.16, offset: 0.02, dead: 30, oneWay: { sign: 1, pitch: 0 } };
    const engaged: RigCoupling = engageTies(rigOf(rod), [{ engaged: true, at: 0, caught: 0 }]).couplings[0]!;
    assert.ok(engaged.type === "sum");
    assert.deepEqual([engaged.least, engaged.most], [0, Infinity]);
    for (const turn of [-200.5, 30, 77.3, 389.9]) {
      const values: readonly number[] = [0, turn, 0, 0, 0];
      const [table, exact]: readonly number[] = [engaged, rod].map((one) => slackOf(rigOf(rod), one, values).value);
      assert.ok(Math.abs(table! - exact!) < 1e-4 * rod.crank);
    }
  });

  test("a rig without ties that change is given back as it is", (): void => {
    const plain: RigCoupling = { type: "table", leader: 0, follower: 3, rows: Float64Array.of(0, 0, 1, 1) };
    const rig: IAutoMovieResolvedRig = rigOf(plain);
    assert.equal(engageTies(rig, carryTies(rig, null, [0, 0, 0, 0, 0])), rig);
  });
});

describe("When a tie changes", (): void => {
  const TOLERANCE: number = 1e-4;
  const next = (
    coupling: RigCoupling,
    read: (second: number) => readonly number[],
    end: number = 2,
  ): INextTieChange | null => {
    const rig: IAutoMovieResolvedRig = rigOf(coupling);
    const allowance: readonly number[] = [1e-9, 1e-9, 1e-9, 1e-9, 1e-9];
    return nextTieChange(rig, carryTies(rig, null, read(0), allowance), {
      moves: () => true,
      read: (coordinate, second) => read(second)[coordinate]!,
    }, { start: 0, end }, allowance, TOLERANCE);
  };

  test("only what a tie reads is read, once for each picture and a few times to find the second", (): void => {
    const FINE: number = 1e-9;
    /** Search with a count of the readings of each coordinate, of which some stand still. */
    const count = (
      coupling: RigCoupling, value: (coordinate: number, second: number) => number, still: readonly number[],
    ): readonly [INextTieChange | null, readonly number[]] => {
      const rig: IAutoMovieResolvedRig = rigOf(coupling);
      const readings: number[] = [0, 0, 0, 0, 0];
      const states: readonly ITieState[] = carryTies(rig, null, readings.map((_, one) => value(one, 0)));
      const change: INextTieChange | null = nextTieChange(rig, states, {
        moves: (coordinate) => !still.includes(coordinate),
        read: (coordinate, second) => {
          ++readings[coordinate];
          return value(coordinate, second);
        },
      }, { start: 0, end: 2 }, readings.map(() => 0), FINE);
      return [change, readings];
    };
    const opens = (one: number, second: number): number => (one === 0 ? 3 : 10 * second * second);
    const [change, readings] = count(lock, opens, [0]);
    assert.ok(change !== null && Math.abs(change.second - Math.sqrt(0.5)) <= FINE);
    // The step at which it opens is the 22nd. Halving it to the tolerance read 25 times more, and all five each time.
    assert.deepEqual([readings[0], ...readings.slice(2)], [1, 0, 0, 0]);
    assert.ok(readings[1]! <= 1 + 22 + 10, `${readings[1]} readings`);

    const rises = (one: number, second: number): number => (one === 0 ? 40 * second - 25 * second * second : 0);
    const [turn, turned] = count(wheel, rises, [1, 2, 3, 4]);
    assert.ok(turn !== null && Math.abs(turn.states[0]!.caught! - 16) <= 1e-9);
    // Cutting by thirds read two places for each of 44 cuts.
    assert.ok(turned[0]! <= 1 + 26 + 30, `${turned[0]} readings`);

    // A tie whose coordinates stand still changes nothing, whatever else moves.
    const [none, unread] = count(lock, opens, [0, 1]);
    assert.equal(none, null);
    assert.deepEqual(unread, [0, 0, 0, 0, 0]);
  });

  test("a lock lets go where the other coordinate enters its range", (): void => {
    // It passes 5 at the root of 5, and that lies between two steps.
    const change: INextTieChange | null = next(lock, (second) => [3, 10 * second * second, 0, 0, 0]);
    assert.ok(change !== null && Math.abs(change.second - Math.sqrt(0.5)) <= TOLERANCE);
    assert.equal(change.states[0]!.engaged, false);
  });

  test("what goes one way is caught at its farthest place, however slowly it turns back", (): void => {
    const rises = (second: number): readonly number[] => [40 * second - 25 * second * second, 0, 0, 0, 0];
    const change: INextTieChange | null = next(wheel, rises);
    // The top of a parabola is flat, so its place is met far better than its second.
    assert.ok(change !== null && Math.abs(change.second - 0.8) <= 1e-2);
    assert.ok(Math.abs(change.states[0]!.caught! - 16) <= 1e-3);
  });

  test("nothing changes while the slack grows, and none is found where it falls from the begin", (): void => {
    assert.equal(next(wheel, (second) => [30 * second, 10 * second, 0, 0, 0]), null);
    assert.equal(next(wheel, (second) => [-30 * second, 0, 0, 0, 0]), null);
  });
});
