import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readOriginalViewJetFrameRows } from "./readOriginalViewJetFrameRows";

describe("readOriginalViewJetFrameRows", () => {
  test("lays out the value, first and second frames as origin, u, v rows", () => {
    const frame = (k: number) => ({ origin: [k, k + 1, k + 2] as [number, number, number], u: [k + 3, k + 4, k + 5] as [number, number, number], v: [k + 6, k + 7, k + 8] as [number, number, number] });
    assert.deepEqual(readOriginalViewJetFrameRows({ value: frame(0), first: frame(10), second: frame(20) }), [
      [0, 1, 2, 3, 4, 5, 6, 7, 8],
      [10, 11, 12, 13, 14, 15, 16, 17, 18],
      [20, 21, 22, 23, 24, 25, 26, 27, 28],
    ]);
  });
});
