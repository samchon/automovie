import type { IAutoMovieMeshPhysicalSource } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { countPhysicalSources } from "./countPhysicalSources";
import { preparePhysicalSources } from "./preparePhysicalSources";

/** Every point of a table in turn. */
function listPoints(sources: readonly IAutoMovieMeshPhysicalSource[]): [string, number][] {
  const { count, at } = preparePhysicalSources(sources);
  return Array.from({ length: count }, (_, reference) => {
    const { domain, id } = at(reference);
    return [domain, id];
  });
}

describe("preparePhysicalSources", () => {
  test("counts the points through every run", () => {
    assert.deepEqual(
      listPoints([{ domain: "a", id: 9 }, { domain: "b", id: 4, count: 3 }, { domain: "a", id: 2, count: 1 }, { domain: "c", id: 0, count: 2 }]),
      [["a", 9], ["b", 4], ["b", 5], ["b", 6], ["a", 2], ["c", 0], ["c", 1]],
    );
  });

  test("reads single points in their own order", () => {
    assert.deepEqual(listPoints([{ domain: "a", id: 9 }, { domain: "a", id: 1 }]), [["a", 9], ["a", 1]]);
    assert.deepEqual(listPoints([]), []);
  });
});

test("large IDs keep the exact offset of a source, including at a late start", () => {
  const last: number = Number.MAX_SAFE_INTEGER;
  const points = preparePhysicalSources([
    { domain: "unused", id: 0, count: 2 },
    { domain: "a", id: last },
    { domain: "a", id: last - 1, count: 2 },
  ]);
  assert.deepEqual([2, 3, 4].map((i) => points.at(i).id), [last, last - 1, last]);
  for (const i of [-1, 0.5, 5]) assert.throws(() => points.at(i), /resident source/);
  const wide = preparePhysicalSources([{ domain: "b", id: 1, count: last }]);
  assert.equal(wide.at(last - 1).id, last);
  assert.equal(wide.count, last);
  assert.throws(() => preparePhysicalSources([{ domain: "b", id: last, count: 2 }]), /safe integer IDs/);
});

test("reports every independent source error in row order and recovers a usable count", () => {
  const errors: [number, string][] = [];
  const report = (index: number, reason: string): void => { errors.push([index, reason]); };
  const last: number = Number.MAX_SAFE_INTEGER;
  assert.equal(countPhysicalSources([
    { domain: " ", id: 0 }, { domain: "a", id: last, count: 2 },
  ], report), 3);
  assert.deepEqual(errors, [[0, "source"], [1, "range"]]);
  errors.length = 0;
  assert.equal(countPhysicalSources([
    { domain: "a", id: 0, count: last },
    { domain: "a", id: 0 },
    { domain: " ", id: -1, count: 0 },
    { domain: "z", id: 0, count: 1.25 },
  ], report), null);
  assert.deepEqual(errors, [[1, "total"], [2, "source"], [2, "count"], [3, "count"]]);
  assert.equal(countPhysicalSources([], report), 0);
  assert.equal(countPhysicalSources([{ domain: "a", id: 3 }], report), 1);
  assert.equal(errors.length, 4);
  assert.throws(() => preparePhysicalSources([
    { domain: "a", id: 0, count: last }, { domain: "b", id: 0 },
  ]), /source count/);
});
