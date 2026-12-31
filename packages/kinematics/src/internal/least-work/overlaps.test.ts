import assert from "node:assert/strict";
import { test } from "vitest";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IBaseUse } from "./IBaseUse";
import { addMomentSpan } from "./addMomentSpan";
import { partUses } from "./partUses";

test.each([32, 64])("one span covers %i later moments without revisiting earlier ones", (count) => {
  const before = Array.from({ length: count }, (_, i) => ({ from: 2 * i, to: 2 * i + 1 }));
  const spans = [...before, ...before.map(({ from, to }) => ({ from: 2 * count + from, to: 2 * count + to }))];
  let calls = 0;
  const bound = (a: number, b: number): number => {
    ++calls;
    return b - a;
  };
  const bridge = { from: 2 * count, to: 4 * count };
  assert.deepEqual(addMomentSpan(spans, bridge, bound), bridge);
  assert.deepEqual(spans, [...before, bridge]);
  assert.ok(calls > 0 && calls <= count * 20, String(calls));
  assert.equal(addMomentSpan(spans, bridge, bound), null);
  const separate = [{ from: 0, to: 2 }];
  const other = { from: 1, to: 3 };
  addMomentSpan(separate, other, (a, b) => a === b ? 0 : -Infinity);
  assert.deepEqual(separate, [{ from: 0, to: 2 }, other]);
});

test.each([32, 64])("splitting a base around %i prior declarations preserves finding order", (count) => {
  let reads = 0;
  const use = (order: number, start: number, end: number): IBaseUse => ({
    name: `base-${order}`, order, ramp: 0, yields: false, pace: { type: "keyed" },
    get interval() {
      ++reads;
      return { start, end };
    },
    keys: [{ second: start, value: [order], rate: null }], in: null,
  });
  const inner = Array.from({ length: count }, (_, i) => use(i, 2 * i + 1, 2 * i + 2));
  const findings: StagedFinding[] = [];
  const result = partUses("joint", [use(count, 0, 2 * count + 1), ...inner], findings);
  const visits = reads;
  assert.deepEqual(result.map(({ order, interval, yields }) => [order, interval.start, interval.end, yields]),
    Array.from({ length: 2 * count + 1 }, (_, i) => [i % 2 ? (i - 1) / 2 : count, i, i + 1, i > 0 && i % 2 === 0]));
  assert.deepEqual(findings.map(({ reason }) => reason), inner.map((one, i) =>
    `base-${count} and ${one.name} both state joint from ${2 * i + 1} to ${2 * i + 2} s. There ${one.name} counts, which is stated first.`));
  assert.ok(visits >= count && visits <= 32 * count, String(visits));
});
