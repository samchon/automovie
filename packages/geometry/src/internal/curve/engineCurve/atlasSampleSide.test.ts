import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieBicubicAtlas64 } from "@automovie/interface";

import { atlasSampleSide } from "./atlasSampleSide";

const occurrences = (fans: string[]): IAutoMovieBicubicAtlas64.IOccurrence[] =>
  fans.map((normalFan, side) => ({
    patch: 0,
    side,
    requests: new Map(),
    binding: { patch: "p", side: side as 0 | 1 | 2 | 3, authority: "curve", start: 0, end: 1, normalFan },
  }));

describe("atlasSampleSide", () => {
  test("names the side of a boundary point and none inside", () => {
    const none = occurrences(["", "", "", ""]);
    assert.deepEqual(
      ([[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5], [0.5, 0.5]] as const).map(([u, v]) => atlasSampleSide(none, u, v)),
      [0, 1, 2, 3, -1],
    );
  });

  test("prefers the side with a stated normal fan at a corner", () => {
    assert.equal(atlasSampleSide(occurrences(["", "", "", ""]), 1, 0), 0);
    assert.equal(atlasSampleSide(occurrences(["", "fold", "", ""]), 1, 0), 1);
    assert.equal(atlasSampleSide(occurrences(["fold", "fold", "", ""]), 1, 0), 0);
  });
});
