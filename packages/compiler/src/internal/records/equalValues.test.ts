import assert from "node:assert/strict";
import { test } from "vitest";

import { equalValues } from "./equalValues";

test.each([8, 16])("refuses before the unpaid pair after %i equal reads", (n) => {
  for (const kind of ["array", "object", "map"] as const) {
    let reads = 0;
    const make = () => {
      if (kind === "map") {
        const map = new Map(Array.from({ length: n + 1 }, (_, i) => [i, i] as const));
        const entries = map.entries.bind(map);
        map.entries = () => {
          const iterator = entries();
          const next = iterator.next.bind(iterator);
          iterator.next = () => { ++reads; return next(); };
          return iterator;
        };
        return map;
      }
      const value = kind === "array" ? [] : {};
      for (let i = 0; i <= n; ++i)
        Object.defineProperty(value, i, { enumerable: true, get() { ++reads; return i; } });
      return value;
    };
    // One root pair, then n entries. The final map key alone would still fit.
    let left = 16 * (1 + (kind === "map" ? 2 * n + 1 : n));
    assert.throws(() => equalValues(make(), make(), true, (resource, count = 1) => {
      if (resource === "traversed" && (left -= count) < 0) throw new Error("unpaid pair");
    }), /unpaid pair/);
    assert.equal(reads, 2 * n, kind);
  }
});

test("only a completed pair of shared branches can stand for another comparison", () => {
  let reads = 0;
  const tree = (depth: number, value: number): object => {
    let part: object = { get x() { ++reads; return value; } };
    for (let i = 0; i < depth; ++i) part = { left: part, right: part };
    return part;
  };
  for (const depth of [8, 16]) {
    const left = tree(depth, 0);
    const right = tree(depth, 0);
    reads = 0;
    assert.ok(equalValues(left, right));
    assert.equal(reads, 2);
    assert.ok(!equalValues([left, left], [right, tree(depth, -0)]));
    assert.equal(reads, 6);
  }
  let a = tree(0, 0);
  let b = tree(0, 0);
  for (let level = 0; level < 12; ++level)
    [a, b] = [{ left: a, right: b }, { left: a, right: b }];
  reads = 0;
  assert.ok(equalValues(tree(12, 0), a));
  assert.equal(reads, 4);
  const source = new Map([["a", 1], ["b", 2]]);
  const copy = new Map(source);
  assert.ok(equalValues([source, source], [copy, copy]));
  copy.delete("a");
  copy.set("a", 1);
  assert.ok(!equalValues(source, copy));
  assert.ok(!equalValues(Array(1), [undefined]));
  assert.ok(!equalValues({ value: 1, errors: [] }, { value: 1, errors: ["missing"] }));
});
