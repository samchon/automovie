import type { IAutoMovieResolvedRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { tiedToLocked } from "./tiedToLocked";

/** Coordinate 1 follows 0, first not at all and then by half. */
const LEVER: IAutoMovieResolvedRig.ICoupling = { type: "table", leader: 0, follower: 1, rows: Float64Array.of(0, 5, 10, 5, 30, 15) };
/** Two slides that move against each other. */
const BALANCE: IAutoMovieResolvedRig.ICoupling = { type: "sum", coordinates: Int32Array.of(1, 2), factors: Float64Array.of(1, 1), least: 0, most: 0 };

describe("What stands with a locked coordinate", (): void => {
  const tied = (locked: readonly number[], leader: number, couplings: readonly IAutoMovieResolvedRig.ICoupling[] = [LEVER, BALANCE]): readonly number[] =>
    [...tiedToLocked({ couplings }, locked, [leader, 5, -5])].sort();

  test("a follower stands with its leader, and what follows it does too", (): void => {
    assert.deepEqual(tied([0], 20), [0, 1, 2]);
  });

  test("a leader stands where moving it would move the follower, and is free where it would not", (): void => {
    assert.deepEqual(tied([2], 20), [0, 1, 2]);
    assert.deepEqual(tied([2], 5), [1, 2]);
    // Between both parts of the table it may still go back.
    assert.deepEqual(tied([2], 10), [1, 2]);
  });

  test("a sum that has room ties nothing", (): void => {
    assert.deepEqual(tied([1], 20, [{ ...BALANCE, least: -1 }]), [1]);
  });
});
