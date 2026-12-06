import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { representableAxis } from "./representableAxis";

function sink(): { items: unknown[][]; push: (...args: unknown[]) => void } {
  const items: unknown[][] = [];
  return { items, push: (...args: unknown[]): void => void items.push(args) };
}

function check(origin: number, spacing: number, count: number): unknown[][] {
  const out = sink();
  representableAxis(origin, spacing, count, "$x", out as unknown as IAutoMovieViolationAppendSink);
  return out.items;
}

describe("representableAxis", (): void => {
  test("accepts knots that increase and stay finite", (): void => {
    assert.equal(check(-1, 0.5, 5).length, 0);
  });

  test("reports the first index whose knot overflows", (): void => {
    const items = check(Number.MAX_VALUE, Number.MAX_VALUE, 4);
    assert.equal(items.length, 1);
    assert.match(String(items[0]![2]), /at index 1$/);
  });

  test("reports a spacing absorbed by the origin's magnitude", (): void => {
    // 2^53 + 1 rounds back to 2^53, so the second knot repeats the first.
    const items = check(2 ** 53, 1, 3);
    assert.deepEqual(items.map((item) => item[3]), [1]);
    assert.match(String(items[0]![2]), /at index 1$/);
  });
});
