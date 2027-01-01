import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryPlainContentOperations } from "../../index";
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

test("UTF-8 scratch and numeric copies unwind while the returned backing stays held through digest", () => {
  const text = "Aé文😀";
  const raw = new Uint8Array(4096).fill(113);
  const input = [text, text, [1, -0, 3], raw, "\ud800"];
  const expected = writePlainBytes(input);
  const refused = new Error("capacity");
  for (const fail of [0, 1, 2, 3, 4, 5, 0]) {
    const sizes: number[] = [];
    let live = 0;
    const active = new Set<() => void>();
    const run = () => AutoMovieGeometryPlainContentOperations.writePlainBytes(input, (size) => {
      sizes.push(size);
      if (sizes.length === fail) throw refused;
      if (size === 8192) assert.equal(live, 4096 + 10 + 10);
      live += size;
      const release = () => { assert.ok(active.delete(release)); live -= size; };
      active.add(release);
      return release;
    });
    if (fail) {
      assert.throws(run, (error) => error === refused);
      assert.equal(live, 0);
    } else {
      const encoded = run();
      assert.deepEqual(encoded, expected);
      assert.deepEqual([...encoded.subarray(18, 28)], [65, 195, 169, 230, 150, 135, 240, 159, 152, 128]);
      assert.equal(live, encoded.buffer.byteLength);
      assert.equal(active.size, 1);
      for (const release of active) release();
      assert.equal(live, 0);
    }
    assert.equal(active.size, 0);
    assert.deepEqual(sizes, [4096, 10, 24, 10, 8192].slice(0, fail || 5));
  }
});

test("a failure after a backing replacement frees the new buffer and cached strings", () => {
  const failure = new Error("field stopped");
  let live = 0;
  const payload = ["é", new Uint8Array(8192), { get next(): never { throw failure; } }];
  assert.throws(() => AutoMovieGeometryPlainContentOperations.writePlainBytes(payload, (size) => {
    live += size;
    return () => { live -= size; };
  }), (error) => error === failure);
  assert.equal(live, 0);
});
