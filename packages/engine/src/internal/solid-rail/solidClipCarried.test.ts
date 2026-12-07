import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSolidCycle } from "@automovie/interface";

import { solidClipCarried } from "./solidClipCarried";

describe("solidClipCarried", () => {
  test("carries the segments when any boundary is exact, and nothing for chords only", () => {
    const exact: IAutoMovieSolidCycle.IExactSegment = { exact: { count: 3, across: (u: number, v: number): [number, number] => [u, v] }, sense: 1 };
    const segments: (IAutoMovieSolidCycle.IExactSegment | null)[] = [null, exact, null];
    assert.equal(solidClipCarried(segments).segments, segments);
    assert.deepEqual(solidClipCarried([null, null]), {});
    assert.deepEqual(solidClipCarried([]), {});
  });
});
