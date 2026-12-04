import type { IAutoMovieChannelLimit } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieEngineResolve } from "../../index";
import { applyKeyedChannelLimit } from "./applyKeyedChannelLimit";

const key = "node:hinge:translation";
const channel = { kind: "node", node: "hinge", path: "translation" } as const;

describe("applyKeyedChannelLimit", () => {
  test("projects bounded components and reports their original crossings in order", () => {
    const value = [-3, 99, 100];
    const limit: IAutoMovieChannelLimit = {
      channel,
      min: [0, null, -5],
      max: [10, null, 50],
    };
    const outcome = applyKeyedChannelLimit(value, limit, key);
    assert.deepEqual(outcome, {
      value: [0, 99, 50],
      violations: [
        { component: 0, bound: "min", limit: 0, actual: -3 },
        { component: 2, bound: "max", limit: 50, actual: 100 },
      ],
    });
    assert.deepEqual(value, [-3, 99, 100]);
  });

  test("owns its result and admits free, interior, and exactly bounded components", () => {
    const value = [0, 5, 10];
    const free = applyKeyedChannelLimit(value, { channel, min: null, max: null }, key);
    assert.deepEqual(free, { value, violations: [] });
    assert.notStrictEqual(free.value, value);
    const bounded = AutoMovieEngineResolve.applyChannelLimit(value, {
      channel,
      min: [0, 0],
      max: [10, 10, 10, null],
    });
    assert.deepEqual(bounded, { value, violations: [] });
    bounded.value[1] = 40;
    assert.equal(value[1], 5);
  });

  test("refuses conflicting and over-width bounds with the public channel label", () => {
    for (const [min, max, message] of [
      [[6], [4], /node:hinge:translation.*min\[0\].*max\[0\].*6 > 4/],
      [[0, 7], null, /node:hinge:translation.*min\[1\].*width 1.*7/],
      [null, [10, 20], /node:hinge:translation.*max\[1\].*width 1.*20/],
    ] satisfies [IAutoMovieChannelLimit["min"], IAutoMovieChannelLimit["max"], RegExp][])
      assert.throws(
        () => AutoMovieEngineResolve.applyChannelLimit([5], { channel, min, max }),
        message,
      );
  });
});
