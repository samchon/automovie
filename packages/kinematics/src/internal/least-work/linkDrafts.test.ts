import { AutoMovieGeometryDependency } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISpanDraft } from "./ISpanDraft";
import { linkDrafts } from "./linkDrafts";
import { meetsTime } from "./meetsTime";

function draft(start: number, end: number, ...unknowns: number[]): ISpanDraft {
  const interval = { start, end };
  return { interval, violated: interval, findings: [], open: { unknowns: new Set(unknowns), statements: new Set() } };
}

test("the time sweep joins exactly the overlapping groups including both sides of a point", (): void => {
  const inputs = [
    draft(1, 2, 0), draft(0, 1, 0), draft(1, 2, 1), draft(0, 2, 2),
    draft(0.5, 1.5, 2, 3), draft(0.75, 1, 3), draft(1, 1, 1, 3), draft(2, 3, 0),
  ];
  for (const rows of [inputs, [...inputs, draft(1, 1, 0, 1)], [...inputs].reverse()]) {
    const pairs: [number, number][] = [];
    rows.forEach((one, i) => rows.forEach((two, j) => {
      if (i < j && meetsTime(one.interval, two.interval) &&
        [...one.open.unknowns].some((value) => two.open.unknowns.has(value))) pairs.push([i, j]);
    }));
    const actual = AutoMovieGeometryDependency.group(rows.length, linkDrafts(rows, new Set()));
    const expected = AutoMovieGeometryDependency.group(rows.length, pairs);
    rows.forEach((_, i) => rows.forEach((__, j) => assert.equal(actual[i] === actual[j], expected[i] === expected[j])));
  }
  const apart = [draft(0, 1, 0), draft(1, 2, 0)];
  assert.deepEqual(linkDrafts([...apart, draft(1, 1, 0)], new Set(apart)), [[0, 2], [1, 2]]);
});

test("independent misses never read each other's intervals and a common overlap takes one edge per join", (): void => {
  for (const count of [8, 16]) {
    let visits = 0;
    const rows = Array.from({ length: count }, (_, i) => ({
      ...draft(0, 1, i),
      get interval() {
        ++visits;
        return { start: 0, end: 1 };
      },
    }));
    assert.deepEqual(linkDrafts(rows, new Set()), []);
    assert.equal(visits, 0);
    const together = rows.map(() => draft(0, 1, 0));
    assert.equal(linkDrafts(together, new Set()).length, count - 1);
  }
});
