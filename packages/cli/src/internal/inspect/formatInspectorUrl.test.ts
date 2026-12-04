import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { AutoMovieCliInspectTypes } from "../../inspect/AutoMovieCliInspectTypes";
import { formatInspectorUrl } from "./formatInspectorUrl";

describe("formatInspectorUrl", () => {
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
      assert.equal(formatInspectorUrl(base, query), expected);
  });

  test("retains repeated keys and distinguishes a literal plus from a space", () => {
    assert.equal(
      formatInspectorUrl("http://127.0.0.1:8080/", [
        ["tag", "A+B"],
        ["tag", "A B"],
        ["tag", "café & tea"],
      ]),
      "http://127.0.0.1:8080/?tag=A%2BB&tag=A+B&tag=caf%C3%A9+%26+tea",
    );
  });
});
