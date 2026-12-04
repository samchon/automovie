import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareLeggedStopLookup } from "./prepareLeggedStopLookup";

describe("prepareLeggedStopLookup", () => {
  test("includes lift, excludes touchdown and reads reordered windows independently", () => {
    const stop = prepareLeggedStopLookup([1, 2, 2, 4, 7, 8]);
    assert.deepEqual(
      [stop(7, 8), stop(2, 4), stop(3, 4), stop(2, 2), stop(0, 2), stop(9, Infinity), stop(2, 4)],
      [7, 2, undefined, undefined, 1, undefined, 2],
    );
  });

  test("keeps the first declared match on unordered stops", () => {
    const stop = prepareLeggedStopLookup([4, 2, 7, 2, 1, 6]);
    assert.deepEqual([stop(0, 6), stop(0, 4), stop(2, 4), stop(5, 6)], [4, 2, 2, undefined]);
  });

  test("reads one stop or none without a chronological index", () => {
    const stop = prepareLeggedStopLookup([2]);
    assert.equal(stop(2, 3), 2);
    assert.equal(stop(1, 2), undefined);
    assert.equal(prepareLeggedStopLookup([])(1, 3), undefined);
  });

  test("bounds stop reads across repeated late swings, including preparation", () => {
    let reads: number = 0;
    const stops: number[] = Array.from({ length: 32 }, (_, i) => i);
    const counted: readonly number[] = new Proxy(stops, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const stop = prepareLeggedStopLookup(counted);
    for (let swing: number = 0; swing < 120; ++swing) {
      assert.equal(stop(31, 32), 31);
      assert.equal(stop(40, 41), undefined);
    }
    // At most two reads per stop during admission and seven per query.
    assert.ok(reads <= 2 * stops.length + 7 * 240, `read ${reads} stop entries`);
  });
});
