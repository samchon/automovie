import type { IAutoMovieViolationCollector } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { intervalRange } from "./intervalRange";

function sink(): { items: unknown[][]; push: (...args: unknown[]) => void } {
  const items: unknown[][] = [];
  return { items, push: (...args: unknown[]): void => void items.push(args) };
}

function check(value: number, min: number, exclusive: boolean, max?: number): unknown[][] {
  const out = sink();
  intervalRange(value, min, exclusive, "$v", "level", out as unknown as IAutoMovieViolationCollector, max);
  return out.items;
}

describe("intervalRange", (): void => {
  test("an inclusive minimum admits itself, an exclusive one does not", (): void => {
    assert.equal(check(0, 0, false).length, 0);
    assert.deepEqual(check(0, 0, true).map((item) => item[2]), ["level must be within (0, Infinity]"]);
  });

  test("a value above the maximum is reported with the closed upper bound", (): void => {
    assert.equal(check(1, 0, false, 1).length, 0);
    assert.deepEqual(check(1.5, 0, false, 1).map((item) => [item[0], item[1], item[2], item[3]]), [["range", "$v", "level must be within [0, 1]", 1.5]]);
  });
});
