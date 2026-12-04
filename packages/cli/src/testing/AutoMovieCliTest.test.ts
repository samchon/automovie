import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { AutoMovieCliTest } from "../index.ts";

describe("AutoMovieCliTest.select", () => {
  const walk: string = "test_walk.ts";
  const turn: string = "test_turn.ts";
  const lift: string = "test_lift.ts";
  const names: readonly string[] = [walk, turn, lift];

  test("unions includes before exclusion and deduplicates names in discovery order", () => {
    const cases: readonly [
      readonly string[],
      readonly string[],
      readonly string[],
    ][] = [
      [[], names, [walk, turn, lift]],
      [
        ["--include=lift", "--include", "walk", "turn", "--exclude", "turn"],
        names,
        [walk, lift],
      ],
      [["--exclude=lift"], names, [walk, turn]],
      [["--include=walk"], [walk, walk], [walk]],
    ];
    for (const [args, available, expected] of cases)
      assert.deepEqual([...AutoMovieCliTest.select(args, available)], expected);
    assert.deepEqual(names, [walk, turn, lift]);
  });

  test("distinguishes malformed selections, unknown terms and an empty result", () => {
    const cases: readonly [readonly string[], RegExp][] = [
      [["--unknown"], /Unexpected argument/u],
      [["walk"], /Unexpected argument/u],
      [["--include"], /at least one nonblank term/u],
      [["--exclude"], /at least one nonblank term/u],
      [["--include="], /requires a nonblank term/u],
      [["--include", " "], /requires a nonblank term/u],
      [["--include=-walk"], /requires a nonblank term/u],
      [["--include", "--exclude=lift"], /at least one nonblank term/u],
      [["--include=missing"], /matched no test/u],
      [["--exclude=missing"], /matched no test/u],
      [["--include=walk", "--exclude=walk"], /selection matched nothing/u],
    ];
    for (const [args, reason] of cases)
      assert.throws(() => AutoMovieCliTest.select(args, names), reason);
    assert.throws(
      () => AutoMovieCliTest.select([], []),
      /selection matched nothing/u,
    );
  });
});
