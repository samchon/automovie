import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { leastValue } from "./leastValue";

describe("leastValue", (): void => {
  test("finds the minimum across cuts via iterative subdivision and preserves missing/sample semantics", (): void => {
    // f(t) = (t - 0.37)^2 on [0, 1] with a cut at 0.6.
    const f = (t: number): number => (t - 0.37) * (t - 0.37);
    const source: IMeasureSource = {
      unit: "1",
      cuts: [0.6],
      read: (t) => ({ type: "range", by: "proof", least: f(t), most: f(t), first: f(t), last: f(t), samples: null, state: null }),
      enclose: (start, end) => {
        const first = f(start);
        const last = f(end);
        const minAt = Math.min(Math.max(0.37, start), end);
        // Deliberately loose lower bound (subtract 0.25*(end-start)^2) to force subdivision.
        const least = f(minAt) - 0.25 * (end - start) * (end - start);
        return { type: "range", by: "proof", least, most: Math.max(first, last), first, last, samples: null, state: null };
      },
    };
    const found = leastValue(source, { start: 0, end: 1 }, 1e-4, 1e-6);
    assert.ok(typeof found !== "string");
    assert.equal(found.by, "proof");
    assert.ok(Math.abs(found.second - 0.37) < 0.015, `second=${found.second}`);
    assert.ok(found.value <= 1e-4, `value=${found.value}`);
  });

  test("returns the first missing reason left-to-right when open cannot halve", (): void => {
    const source: IMeasureSource = {
      unit: "1",
      cuts: [0.5],
      read: () => ({ type: "open", missing: "point-miss", halve: false }),
      enclose: (start, end) =>
        start < 0.5 && end - start > 0.25
          ? { type: "open", missing: "outer-miss", halve: true }
          : { type: "open", missing: `miss-${start}-${end}`, halve: false },
    };
    assert.equal(leastValue(source, { start: 0, end: 1 }, 1e-3, 1e-3), "miss-0-0.25");
  });
});
