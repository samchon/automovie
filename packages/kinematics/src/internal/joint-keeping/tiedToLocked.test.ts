import type { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedCoordinate, IAutoMovieResolvedRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { restNear } from "./restNear";
import { tiedToLocked } from "./tiedToLocked";

type RigCoupling = AutoMovieGeometryRigRoomOperations.RigCoupling;

/** Coordinate 1 follows 0, first not at all and then by half. */
const LEVER: RigCoupling = { type: "table", leader: 0, follower: 1, rows: Float64Array.of(0, 5, 10, 5, 30, 15) };
/** Two slides that move against each other. */
const BALANCE: IAutoMovieResolvedRig.ISum = { type: "sum", coordinates: Int32Array.of(1, 2), factors: Float64Array.of(1, 1), least: 0, most: 0 };
/** A slide on a crank, farthest at 0 degrees. */
const CRANK: RigCoupling = { type: "rod", leader: 0, follower: 1, crank: 0.05, rod: 0.15, offset: 0, dead: 0 };

/** A rig of three channels, the first of them from `least` to 30. */
const rigOf = (couplings: readonly RigCoupling[], least: number): IAutoMovieResolvedRig => ({
  rig: { type: "rig", id: "tied", links: [{ id: "base", mass: null, solids: [] }] },
  digest: "",
  links: [{ id: "base", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
  coordinates: ([[least, 30], [-Infinity, Infinity], [-Infinity, Infinity]] as const).map(([from, most]): IAutoMovieResolvedCoordinate => ({
    of: "channel", axis: null, link: -1, motion: "channel", unit: "deg", least: from, most, rest: 0, by: null,
  })),
  couplings, sites: [], shares: [], ends: [], carriers: [], symmetries: [], mass: null,
});

describe("What stands with a locked coordinate", (): void => {
  const tied = (locked: readonly number[], leader: number, couplings: readonly RigCoupling[] = [LEVER, BALANCE]): readonly number[] =>
    [...tiedToLocked(rigOf(couplings, couplings.includes(CRANK) ? -30 : 0), locked, [leader, 5, -5], TRIAL_SETTING.tolerance)].sort();

  test("a follower stands with its leader, and what follows it does too", (): void => {
    assert.deepEqual(tied([0], 20), [0, 1, 2]);
  });

  test("a leader stands where moving it would move the follower, and is free where it would not", (): void => {
    assert.deepEqual(tied([2], 20), [0, 1, 2]);
    assert.deepEqual(tied([2], 5), [1, 2]);
    // Between both parts of the table it may still go back.
    assert.deepEqual(tied([2], 10), [1, 2]);
  });

  test("a leader at the end of its range has no way on that side", (): void => {
    assert.deepEqual(tied([1], 30, [LEVER]), [0, 1]);
  });

  test("a crank stands with its slide, also where its turn begins without moving that", (): void => {
    for (const turn of [0, 20]) assert.deepEqual(tied([1], turn, [CRANK]), [0, 1]);
  });

  test("two open factors can move a follower even when both start at zero", (): void => {
    const product = { ...BALANCE, times: Int32Array.of(0, -1) };
    const rig = rigOf([product], 0);
    const held = (locked: number[], x: number) =>
      [...tiedToLocked(rig, locked, [x, 0, 0], TRIAL_SETTING.tolerance)].sort();
    assert.deepEqual(held([], 0), []);
    assert.deepEqual(held([0], 0), [0, 2]);
    assert.deepEqual(held([0], 1), [0]);
    assert.deepEqual(held([0, 1], 1), [0, 1, 2]);
  });

  test("a whole turn can move a multiplier, and a free turn rests inside its range", (): void => {
    const rig = rigOf([{ ...BALANCE, times: Int32Array.of(0, -1) }], 0);
    const coordinates = rig.coordinates.map((one) => ({ ...one, motion: "turn" as const, least: -600, most: 600 }));
    for (const sign of [-1, 1]) {
      assert.equal(restNear({ coordinates, couplings: rig.couplings }, 0, sign * 580), 0);
      assert.equal(restNear({ coordinates, couplings: [] }, 0, sign * 580), sign * 360);
    }
  });

  test("a sum that has room ties nothing", (): void => {
    assert.deepEqual(tied([1], 20, [{ ...BALANCE, least: -1 }]), [1]);
  });
});
