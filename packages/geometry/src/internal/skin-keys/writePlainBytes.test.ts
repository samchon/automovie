import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { writePlainBytes } from "./writePlainBytes";

describe("writePlainBytes", (): void => {
  test("differs for every pair of different data", (): void => {
    const all: unknown[] = [
      undefined, null, false, true, 0, -0, 1, NaN, Infinity, "", "0", "ab", [], [0], [-0], [0, 0], ["0"], [null],
      [[0], 0], [0, [0]], [[0, 0]], {}, { a: 1 }, { b: 1 }, { a: undefined }, { a: "1" }, { a: 1, b: 2 }, { a: { b: 2 } },
      ["a", 1], ["a1"], new Float32Array([0]), new Float64Array([0]), new Int32Array([0]), new Float32Array(0),
      new Map(), new Set(), new Map([["a", 1]]), new Map([["a", 2]]), new Set(["a"]), new Set(["b"]), new Set(["a", "b"]), new Set([["a", 1]]),
    ];
    const seen: Set<string> = new Set(all.map((one: unknown): string => Buffer.from(writePlainBytes(one)).toString("hex")));
    assert.equal(seen.size, all.length);
  });

  test("reads a view alone, and data beyond its first buffer", (): void => {
    const long: Float64Array = Float64Array.from({ length: 40_000 }, (_: unknown, i: number): number => Math.sin(i));
    const part: Float64Array = long.subarray(5, 20_005);
    assert.deepEqual(writePlainBytes({ part }), writePlainBytes({ part: part.slice() }));
    assert.equal(writePlainBytes([long, long]).length > 2 * long.byteLength, true);
    for (const other of [(): void => undefined, new Date(0), /a/u, new WeakMap(), Symbol("a")])
      assert.throws((): unknown => writePlainBytes({ other }), /plain/u);
  });
});
