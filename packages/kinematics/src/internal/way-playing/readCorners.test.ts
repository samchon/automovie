import assert from "node:assert/strict";
import { test } from "vitest";

import { readCorners } from "./readCorners";

test.each([32, 64])("ordered passes visit only nearby corners across %i advances and reversals", (count) => {
  const tolerance = 1e-12;
  let reads = 0;
  const all = Array.from({ length: count }, (_, i) => (i + 0.5) / count);
  const params = new Proxy(all, {
    get(target, key) {
      if (typeof key === "string" && /^[0-9]+$/u.test(key)) ++reads;
      return Reflect.get(target, key, target);
    },
  });
  const corners = readCorners(params, tolerance);
  const check = (first: number, last: number) => {
    const { begin, end } = corners(first, last);
    const selected: number[] = [];
    for (let i = begin; i < end; ++i) {
      const knot = params[i]!;
      if (Math.abs(first - knot) <= tolerance || Math.abs(last - knot) <= tolerance || first < knot !== last < knot)
        selected.push(knot);
    }
    assert.deepEqual(selected, all.filter((knot) =>
      Math.abs(first - knot) <= tolerance || Math.abs(last - knot) <= tolerance || first < knot !== last < knot));
  };
  for (let i = 0; i < count; ++i) check(i / count, (i + 1) / count);
  for (let i = count; i > 0; --i) check(i / count, (i - 1) / count);
  assert.ok(reads <= 12 * count, String(reads));
  for (const shift of [0, tolerance, -tolerance, 2 * tolerance, -2 * tolerance]) {
    check(all[7]! + shift, all[15]! - shift);
    check(all[22]! + shift, all[3]! - shift);
    check(all[9]! + shift, all[9]! + shift);
  }
});
