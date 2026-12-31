import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { normBinary64 } from "./normBinary64";

describe("normBinary64", (): void => {
  test("reads only indices within array-like length for length 2 and 3 views", (): void => {
    let outOfBoundsReads: number = 0;
    const view2: ArrayLike<number> = {
      length: 2,
      0: 3,
      1: 4,
      get 2(): number {
        ++outOfBoundsReads;
        return 99;
      },
      get 3(): number {
        ++outOfBoundsReads;
        return 99;
      },
    } as ArrayLike<number>;
    assert.equal(normBinary64(view2), 5);
    assert.equal(outOfBoundsReads, 0);

    const view3: ArrayLike<number> = {
      length: 3,
      0: 2,
      1: 3,
      2: 6,
      get 3(): number {
        ++outOfBoundsReads;
        return 99;
      },
    } as ArrayLike<number>;
    assert.equal(normBinary64(view3), 7);
    assert.equal(outOfBoundsReads, 0);
  });
});
