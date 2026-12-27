import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IJudgedLeaf } from "./IJudgedLeaf";
import type { IJudgedWindow } from "./IJudgedWindow";
import type { ILeafPart } from "./ILeafPart";
import { findFirst } from "./findFirst";

function makeWindow(
  start: number,
  end: number,
  miss: IEnclosed,
): IJudgedWindow {
  return {
    interval: { start, end },
    miss,
    parts: [null],
  };
}

function makeLeaf(enclose: (start: number, end: number) => IEnclosed): IJudgedLeaf {
  return {
    measure: 0,
    unit: "m",
    tolerance: 1,
    cost: 1,
    follows: false,
    ask: () => [],
    enclose: (start, end): ILeafPart => ({
      interval: { start, end },
      miss: enclose(start, end),
      reached: 0,
      by: "proof",
      missing: null,
      value: null,
    }),
  };
}

describe("First-true second search (findFirst)", (): void => {
  test("on a slow ramp to zero miss, returns the last bracket before miss === 0 rather than stopping early at 0.25", (): void => {
    const shortest: number = 0.01;
    // miss(t) = max(0, 1.5 - t): reaches 1.0 at t = 0.5, 0.25 at t = 1.25, and 0 at t = 1.5.
    const missAt = (t: number): number => Math.max(0, 1.5 - t);
    const leaf: IJudgedLeaf = makeLeaf((start, end) => ({
      first: missAt(start),
      last: missAt(end),
      least: missAt(end),
      most: missAt(start),
    }));
    const combine = (parts: readonly (ILeafPart | null)[]): IEnclosed =>
      parts[0]!.miss;
    const windows: readonly IJudgedWindow[] = [
      makeWindow(0, 0.4, { first: 1.5, last: 1.1, least: 1.1, most: 1.5 }),
      makeWindow(0.4, 0.5, { first: 1.1, last: 1.0, least: 1.0, most: 1.1 }),
      makeWindow(0.5, 2.0, { first: 1.0, last: 0, least: 0, most: 1.0 }),
    ];

    const second: number | null = findFirst(windows, [leaf], combine, shortest);
    assert.ok(second !== null, "expected a first-true second");
    assert.ok(
      second >= 1.5 - shortest && second <= 1.5,
      `expected second in [1.5 - shortest, 1.5], got ${second}`,
    );
  });

  test("when miss only comes near 0 without reaching it, returns first second within least + 0.25", (): void => {
    const shortest: number = 0.01;
    // miss(t) = 0.4 + |t - 1.5|: minimum is 0.4 at t = 1.5, hits 0.65 at t = 1.25.
    const missAt = (t: number): number => 0.4 + Math.abs(t - 1.5);
    const leaf: IJudgedLeaf = makeLeaf((start, end) => {
      const a: number = missAt(start);
      const b: number = missAt(end);
      const minMid: number = start <= 1.5 && end >= 1.5 ? 0.4 : Math.min(a, b);
      return {
        first: a,
        last: b,
        least: minMid,
        most: Math.max(a, b),
      };
    });
    const combine = (parts: readonly (ILeafPart | null)[]): IEnclosed =>
      parts[0]!.miss;
    const windows: readonly IJudgedWindow[] = [
      makeWindow(0, 0.8, { first: 1.9, last: 1.1, least: 1.1, most: 1.9 }),
      makeWindow(0.8, 0.9, { first: 1.1, last: 1.0, least: 1.0, most: 1.1 }),
      makeWindow(0.9, 2.1, { first: 1.0, last: 1.0, least: 0.4, most: 1.0 }),
    ];

    const second: number | null = findFirst(windows, [leaf], combine, shortest);
    assert.ok(second !== null, "expected a near-miss second");
    assert.ok(
      second >= 1.25 - shortest && second <= 1.25 + shortest,
      `expected second near 1.25, got ${second}`,
    );
  });

  test("bounds enclosure calls under admissible loose enclosures without halving below shortest", (): void => {
    const shortest: number = 1 / 64;
    let calls: number = 0;
    const leaf: IJudgedLeaf = makeLeaf(() => {
      ++calls;
      if (calls > 512)
        throw new Error(`findFirst loose-enclosure runaway: ${calls} calls`);
      return { first: 0.75, last: 0.75, least: 0, most: 0.75 };
    });
    const combine = (parts: readonly (ILeafPart | null)[]): IEnclosed =>
      parts[0]!.miss;
    const windows: readonly IJudgedWindow[] = [
      makeWindow(0, 1, { first: 1.5, last: 1.5, least: 1.5, most: 1.5 }),
      makeWindow(1, 2, { first: 0.75, last: 0.75, least: 0, most: 0.75 }),
    ];

    const second: number | null = findFirst(windows, [leaf], combine, shortest);
    assert.equal(second, 1);
    assert.ok(calls <= 512, `expected <= 512 enclose calls, got ${calls}`);
  });

  test("handles adjacent floating endpoints, interior short zero, and memo invalidation when known changes", (): void => {
    const start: number = 1;
    const end: number = 1 + Number.EPSILON;
    let adjCalls: number = 0;
    const adjLeaf: IJudgedLeaf = makeLeaf(() => {
      ++adjCalls;
      if (adjCalls > 32) throw new Error("adjacent float runaway");
      return { first: 0.75, last: 0, least: 0, most: 0.75 };
    });
    const adjWindows: readonly IJudgedWindow[] = [
      makeWindow(0, start, { first: 2, last: 2, least: 2, most: 2 }),
      makeWindow(start, end, { first: 0.75, last: 0, least: 0, most: 0.75 }),
    ];
    assert.equal(findFirst(adjWindows, [adjLeaf], (parts) => parts[0]!.miss, 0.01), start);

    // Follow-dependent leaf: recomputes when `before` changes, reuses identical (start, end, known) across passes,
    // and reads fresh data on a second `findFirst` invocation.
    let invocationOffset: number = 0;
    const seen = new Map<string, number>();
    const followLeaf: IJudgedLeaf = {
      measure: 0,
      unit: "m",
      tolerance: 1,
      cost: 1,
      follows: true,
      ask: () => [],
      enclose: (a, b, before): ILeafPart => {
        const key: string = `${a}:${b}`;
        seen.set(key, (seen.get(key) ?? 0) + 1);
        const prevTag: number = before?.value === null || before === null ? 0 : before.value.first;
        const val: number = 0.5 + invocationOffset + prevTag * 0;
        return {
          interval: { start: a, end: b },
          miss: { first: val, last: val, least: 0.1, most: val },
          reached: val,
          by: "proof",
          missing: null,
          value: { type: "range", by: "proof", samples: null, state: null, first: a, last: b, least: a, most: b },
        };
      },
    };
    const windows: readonly IJudgedWindow[] = [
      makeWindow(0, 1, { first: 2, last: 2, least: 2, most: 2 }),
      makeWindow(1, 2, { first: 0.5, last: 0.5, least: 0.1, most: 0.5 }),
    ];
    const firstRun = findFirst(windows, [followLeaf], (parts) => parts[0]!.miss, 0.25);
    assert.equal(firstRun, 1);
    const maxPerInterval = Math.max(...seen.values());
    assert.equal(maxPerInterval, 1, "passes 2-3 must reuse pass-1 memoized enclosures for identical (start, end, known)");

    // Second invocation must not share memo state with the first.
    invocationOffset = 0.25;
    const callsBefore: number = [...seen.values()].reduce((a, b) => a + b, 0);
    const secondRun = findFirst(windows, [followLeaf], (parts) => parts[0]!.miss, 0.25);
    const callsAfter: number = [...seen.values()].reduce((a, b) => a + b, 0);
    assert.equal(secondRun, 1);
    assert.ok(callsAfter > callsBefore, "second invocation must read fresh enclosures");
  });
});
