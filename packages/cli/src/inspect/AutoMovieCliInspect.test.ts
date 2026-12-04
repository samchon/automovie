import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { AutoMovieCliInspect, type AutoMovieCliInspectTypes } from "../index.ts";

describe("AutoMovieCliInspect.formatUrl", () => {
  test("keeps a bare URL and encodes query pairs in order", () => {
    const base: string = "http://127.0.0.1:8080/";
    const cases: readonly [
      readonly AutoMovieCliInspectTypes.QueryPair[],
      string,
    ][] = [
      [[], base],
      [
        [["parts", "hero/torso"], ["at", "1 2"]],
        base + "?parts=hero%2Ftorso&at=1+2",
      ],
    ];
    for (const [query, expected] of cases)
      assert.equal(AutoMovieCliInspect.formatUrl(base, query), expected);
  });
});
