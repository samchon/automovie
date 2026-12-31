import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { listUnprovenPictures } from "./listUnprovenPictures";

describe("listUnprovenPictures", (): void => {
  const keysOf = (...certified: readonly boolean[]) => certified.map((one, index) => ({ pose: 4 * index, certified: one }));

  test("lists what lies between the solved poses of the lines that are not certified", (): void => {
    const nothing = (): number => Infinity;
    assert.deepEqual(listUnprovenPictures(keysOf(true, false, true), [0, 4, 8, 2], nothing), [1, 3]);
    assert.deepEqual(listUnprovenPictures(keysOf(true, true, false), [8, 4, 0], nothing), [5, 6, 7]);
    assert.deepEqual(listUnprovenPictures(keysOf(true, false), [0, 1, 2, 3, 4], nothing), []);
    assert.deepEqual(listUnprovenPictures(keysOf(true), [0], nothing), []);
  });

  test("passes over poses between two pictures", (): void => {
    assert.deepEqual(listUnprovenPictures(keysOf(true, false), [0, 1.5, 1.75, 4], () => Infinity), [1, 2, 3]);
  });

  test("leaves a bounded gap out, unless its line fails without any other", (): void => {
    assert.deepEqual(listUnprovenPictures(keysOf(true, false), [0, 2, 4], (from) => from === 0 ? 0 : Infinity), [3]);
    assert.deepEqual(listUnprovenPictures(keysOf(true, false), [0, 2, 4], () => 1), [1, 3]);
  });

  test("keeps a finite gap over the limit beside a gap without a bound", (): void => {
    const keys = keysOf(true, false, true, false);
    const solved = [12, 2, 4, 8, 0, 6, 10];
    const seen: number[] = [];
    const open = listUnprovenPictures(keys, solved, (from) => {
      seen.push(from);
      if (from === 0) return 1 + Number.EPSILON;
      if (from === 10) return 1;
      return Infinity;
    });
    assert.deepEqual(open, [1, 3, 9]);
    assert.deepEqual(seen, [0, 2, 8, 10]);
  });
});
