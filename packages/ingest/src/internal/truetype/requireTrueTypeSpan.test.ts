import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { requireTrueTypeSpan } from "./requireTrueTypeSpan";

describe("requireTrueTypeSpan", (): void => {
  const font = openTrueTypeBytes(new Uint8Array(8));

  test("admits every span inside the bytes, empty spans and the final byte included", (): void => {
    for (const [offset, size] of [
      [0, 8],
      [7, 1],
      [8, 0],
      [0, 0],
    ])
      assert.doesNotThrow(() => requireTrueTypeSpan(font, offset!, size!, "table"));
  });

  test("names the span and the bytes it leaves", (): void => {
    assert.throws(() => requireTrueTypeSpan(font, 7, 2, "head"), {
      message: "TrueType head at byte 7 with length 2 lies outside the 8 font bytes",
    });
    assert.throws(() => requireTrueTypeSpan(openTrueTypeBytes(new Uint8Array(2), "kern subtable"), 0, 4, "pair"), {
      message: "TrueType pair at byte 0 with length 4 lies outside the 2 kern subtable bytes",
    });
  });

  test("refuses negative, fractional and unsafe spans", (): void => {
    for (const [offset, size] of [
      [-1, 1],
      [0, -1],
      [0.5, 1],
      [0, Number.MAX_SAFE_INTEGER + 1],
      [Number.NaN, 0],
    ])
      assert.throws(() => requireTrueTypeSpan(font, offset!, size!, "table"), /lies outside the 8 font bytes/u);
  });
});
