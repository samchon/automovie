import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { dimension } from "./dimension";

function sink(): { items: unknown[][]; push: (...args: unknown[]) => void } {
  const items: unknown[][] = [];
  return { items, push: (...args: unknown[]): void => void items.push(args) };
}

describe("dimension", (): void => {
  test("accepts a safe integer of at least two", (): void => {
    const out = sink();
    assert.equal(dimension(2, "$n", out as unknown as IAutoMovieViolationAppendSink), true);
    assert.equal(out.items.length, 0);
  });

  test("reports one, a fraction and an unsafe integer", (): void => {
    for (const value of [1, 2.5, 2 ** 53]) {
      const out = sink();
      assert.equal(dimension(value, "$n", out as unknown as IAutoMovieViolationAppendSink), false);
      assert.deepEqual([out.items[0]![0], out.items[0]![1], out.items[0]![3]], ["range", "$n", value]);
    }
  });
});
