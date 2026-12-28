import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createJsonPieces } from "./createJsonPieces";

describe("createJsonPieces", (): void => {
  /** Every piece of a value, in order. */
  function pieces(value: unknown, size: number): string[] {
    const next: () => string | null = createJsonPieces(value, size);
    const all: string[] = [];
    for (let piece: string | null; (piece = next()) !== null; ) all.push(piece);
    return all;
  }

  test("writes what JSON.stringify writes, whatever the length of a piece", (): void => {
    const values: readonly unknown[] = [
      null, 1.5, -0, NaN, "quote\"\u2028\ud800", true, false, [], {}, [[]], [{}],
      [undefined, (): void => {}, Symbol("no"), NaN, Infinity, 1, 2, "x", 3],
      { left: undefined, out: (): void => {}, symbol: Symbol("no"), kept: null, "a b": 1 },
      { at: new Date(0), boxed: [Object(1), Object("two"), Object(false)] },
      { named: { toJSON: (key: string): string => `under ${key}` }, list: [{ toJSON: (key: string): string => key }] },
      { gone: { toJSON: (): undefined => undefined }, stays: 1 },
      new Map([["lost", 1]]), Float64Array.of(1, 2),
      // eslint-disable-next-line no-sparse-arrays
      [1, , 3],
    ];
    for (const value of values)
      for (const size of [1, 7, 65_536])
        assert.equal(pieces(value, size).join(""), JSON.stringify(value), String(size));
  });

  test("holds one piece at a time, and a depth that no call stack would hold", (): void => {
    let deep: unknown = 1;
    for (let i: number = 0; i < 100_000; ++i) deep = [deep];
    const all: string[] = pieces({ deep, times: new Array<number>(20_000).fill(0.25) }, 1_000);
    const text: string = all.join("");
    assert.equal(text.length, '{"deep":1,"times":[]}'.length + 200_000 + 20_000 * 5 - 1);
    // The last step of a piece writes at most one run of 4,096 numbers beyond it.
    assert.ok(all.every((piece: string): boolean => piece.length <= 1_000 + 4_096 * 5));
    assert.ok(all.slice(0, -1).every((piece: string): boolean => piece.length >= 1_000));
  });

  test("refuses a value that contains itself, and writes one that stands in two places twice", (): void => {
    const ring: Record<string, unknown> = {};
    ring.self = [ring];
    assert.throws((): unknown => pieces(ring, 1), /circular structure/u);
    const one = { id: "hip" };
    assert.equal(pieces([one, one], 1).join(""), '[{"id":"hip"},{"id":"hip"}]');
  });
});
