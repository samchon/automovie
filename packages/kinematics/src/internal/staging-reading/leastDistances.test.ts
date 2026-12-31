import type { IAutoMovieResolvedDuration, IAutoMovieResolvedMoment } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { leastDistances } from "./leastDistances";

const at = (
  between: IAutoMovieResolvedMoment["between"] = null,
  second: number | null = null,
): IAutoMovieResolvedMoment => ({ statement: null, side: "at", shift: 0, second, between });

const bound = (from: number, to: number, least: number, most: number = Infinity): IAutoMovieResolvedDuration => ({
  from, to, least, most, prefers: null, statement: null, limit: null,
});

describe("The least time to one moment", (): void => {
  test("comes from the bounds that lead there alone", (): void => {
    // 0 to 1 takes 2 to 5 s, 1 to 2 at least 3 s, and 3 lies at a quarter from 0 to 2. Nothing leads on from 4.
    const run = leastDistances.prepare(
      [at(), at(), at(), at({ from: 0, to: 2, share: 0.25 }), at()],
      [bound(0, 1, 2, 5), bound(1, 2, 3), bound(0, 4, 7)],
    );
    assert.equal(run.towards(2)(0), 5);
    assert.equal(run.towards(2)(1), 3);
    assert.equal(run.towards(1)(0), 2);
    // A greatest duration is a least one backwards.
    assert.equal(run.towards(0)(1), -5);
    // The share needs both of its ends: 0.75 * 0 + 0.25 * 5.
    assert.equal(run.towards(3)(0), 1.25);
    assert.equal(run.towards(4)(0), 7);
    assert.equal(run.towards(2)(4), -Infinity);
    assert.equal(run.towards(0)(2), -Infinity);
    assert.equal(run.towards(2)(2), 0);
  });

  test.each([
    ["a chain", [at(), at(), at(), at()], [bound(0, 1, 0.1), bound(1, 2, 0.2), bound(2, 3, 0.3), bound(0, 3, 0.5)]],
    ["stated seconds", [at(null, 0), at(null, 0.1), at(null, 0.7), at()], [bound(1, 3, 0.2, 0.4), bound(2, 3, -0.3)]],
    ["shares of shares", [at(), at(), at({ from: 0, to: 1, share: 0.3 }), at({ from: 2, to: 1, share: 0.7 }), at()], [
      bound(0, 1, 0.1, 0.9), bound(3, 4, 0.2),
    ]],
    ["a share inside of a cycle", [at(), at(), at({ from: 0, to: 1, share: 0.6 }), at()], [
      bound(0, 1, 1.1, 1.3), bound(2, 0, -0.9), bound(2, 3, 0.2, 0.3),
    ]],
    ["a contradiction before the moment", [at(), at(), at(), at()], [
      bound(0, 1, 0.3), bound(1, 0, -0.1), bound(1, 2, 0.2), bound(2, 3, 0.1),
    ]],
    ["a contradiction beside the moment", [at(), at(), at(), at()], [
      bound(0, 1, 0.3), bound(0, 2, 0.1), bound(2, 3, 0.4), bound(3, 2, 0.2),
    ]],
  ] satisfies readonly (readonly [string, IAutoMovieResolvedMoment[], IAutoMovieResolvedDuration[]])[])(
    "has the bits of the whole row for %s, in any order of the questions", (_, moments, durations): void => {
      const run = leastDistances.prepare(moments, durations);
      const whole = moments.map((_, source) => run(source));
      const reads = moments.map((_, destination) => run.towards(destination));
      for (const order of [[...moments.keys()], [...moments.keys()].reverse()])
        for (const destination of order)
          for (const source of order)
            assert.ok(
              Object.is(reads[destination]!(source), whole[source]![destination]),
              `${source} to ${destination}: ${reads[destination]!(source)} instead of ${whole[source]![destination]}`,
            );
    },
  );

  test("knows nothing of a moment that does not exist", (): void => {
    assert.equal(leastDistances.prepare([], []).towards(0)(0), -Infinity);
    const run = leastDistances.prepare([at(), at()], [bound(0, 1, 1)]);
    for (const [from, to] of [[-1, 1], [2, 1], [0, -1], [0, 2]] as const)
      assert.equal(run.towards(to)(from), -Infinity);
  });

  test.each([16, 32])("reads its own branch alone among %i", (count): void => {
    let shares = 0;
    // Each branch is one moment after the begin and the half way to it.
    const moments = [at(), ...Array.from({ length: count }, (_, i): IAutoMovieResolvedMoment[] => [
      at(), at({ from: 0, to: 2 * i + 1, get share() { ++shares; return 0.5; } }),
    ]).flat()];
    const run = leastDistances.prepare(moments, Array.from({ length: count }, (_, i) => bound(0, 2 * i + 1, i + 1)));
    shares = 0;
    const rows = vi.spyOn(Float64Array.prototype, "fill");
    try {
      for (let i = 0; i < count; ++i) assert.equal(run.towards(2 * i + 2)(0), (i + 1) / 2);
      // The share is read behind each of its two ends, and one row of all moments serves every question.
      assert.ok(shares <= 2 * count, `${shares} shares`);
      assert.equal(rows.mock.calls.length, 1);
      shares = 0;
      rows.mockClear();
      for (let i = 0; i < count; ++i) assert.equal(run(0)[2 * i + 2], (i + 1) / 2);
      // The whole row goes past all branches each time.
      assert.ok(shares >= count * count, `${shares} shares of whole rows`);
      assert.equal(rows.mock.calls.length, count);
    } finally {
      rows.mockRestore();
    }
  });
});
