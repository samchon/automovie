import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryText } from "./AutoMovieGeometryText";

describe("AutoMovieGeometryText", (): void => {
  test("orders strings strictly by UTF-16 code units across ASCII, prefixes and supplementary pairs", (): void => {
    // Lead surrogate U+D800 sorts before BMP U+FFFF under UTF-16 code-unit order.
    const sorted: readonly string[] = [
      "",
      "0",
      "A",
      "B",
      "Z",
      "a",
      "ab",
      "abc",
      "b",
      "\u{10000}",
      "\uffff",
    ];
    for (let i: number = 0; i < sorted.length; ++i) {
      assert.equal(
        AutoMovieGeometryText.compareCodeUnits(sorted[i]!, sorted[i]!),
        0,
      );
      for (let j: number = i + 1; j < sorted.length; ++j) {
        assert.equal(
          AutoMovieGeometryText.compareCodeUnits(sorted[i]!, sorted[j]!),
          -1,
        );
        assert.equal(
          AutoMovieGeometryText.compareCodeUnits(sorted[j]!, sorted[i]!),
          1,
        );
      }
    }
  });

  test("selects an English spelling-based article for vowels, consonants, symbols and empty labels", (): void => {
    for (const label of [
      "arc",
      "Edge",
      "index",
      "Origin",
      "unit",
      "ALPHA",
      "U",
    ])
      assert.equal(AutoMovieGeometryText.withArticle(label), `an ${label}`);

    for (const label of [
      "",
      " ",
      "bar",
      "Cylinder",
      "yAxis",
      "3d",
      "-offset",
      "α",
    ])
      assert.equal(AutoMovieGeometryText.withArticle(label), `a ${label}`);
  });
});
