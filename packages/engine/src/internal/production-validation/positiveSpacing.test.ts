import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { positiveSpacing } from "./positiveSpacing";

function sink(): { items: unknown[][]; push: (...args: unknown[]) => void } {
  const items: unknown[][] = [];
  return { items, push: (...args: unknown[]): void => void items.push(args) };
}

describe("positiveSpacing", (): void => {
  test("accepts a positive spacing and reports zero or less", (): void => {
    const out = sink();
    const s = out as unknown as IAutoMovieViolationAppendSink;
    assert.deepEqual([positiveSpacing(1e-300, "$s", s), positiveSpacing(0, "$s", s), positiveSpacing(-1, "$s", s)], [true, false, false]);
    assert.deepEqual(out.items.map((item) => item[3]), [0, -1]);
  });
});
