import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieLayoutText } from "@automovie/interface";
import { breakTextLines } from "./breakTextLines";
import { readTextDirection } from "./readTextDirection";

describe("breakTextLines", (): void => {
  /** Break where a line would have more than `most` characters. */
  function lines(text: string, most: number): string[] {
    return breakTextLines(text, (line: IAutoMovieLayoutText.ITextLine): boolean => [...line.text].length <= most)
      .map(({ text }: IAutoMovieLayoutText.ITextLine): string => text);
  }

  test("breaks at spaces and forced breaks and keeps a long word whole", (): void => {
    assert.deepEqual(lines("Open all day", 8), ["Open all", "day"]);
    assert.deepEqual(lines("Open\nall day", 20), ["Open", "all day"]);
    assert.deepEqual(lines("a\n\nb", 20), ["a", "", "b"]);
    assert.deepEqual(lines("no extraordinary", 5), ["no", "extraordinary"]);
    assert.deepEqual(lines("well-known 3-4", 5), ["well-", "known", "3-4"]);
    assert.deepEqual(lines("10\u00A0km far", 5), ["10\u00A0km", "far"]);
  });

  test("breaks between ideographs, and neither before closing nor after opening marks", (): void => {
    // "Tokyo Tower." in Japanese, whose full stop may not open a line.
    assert.deepEqual(lines("\u6771\u4EAC\u5854\u3002", 2), ["\u6771\u4EAC", "\u5854\u3002"]);
    assert.deepEqual(lines("\u6771\u4EAC\u5854\u3002", 3), ["\u6771\u4EAC", "\u5854\u3002"]);
    assert.deepEqual(lines("\u6771\u300C\u4EAC\u300D", 2), ["\u6771", "\u300C\u4EAC\u300D"]);
    // The small tsu and the long mark stay with the syllable before them.
    assert.deepEqual(lines("\u30D9\u30C3\u30C9", 1), ["\u30D9\u30C3", "\u30C9"]);
  });

  test("breaks Korean at spaces and Thai at its words", (): void => {
    assert.deepEqual(lines("\uC5F4\uB9B0 \uBB38", 2), ["\uC5F4\uB9B0", "\uBB38"]);
    assert.deepEqual(lines("\uC5F4\uB9B0\uBB38", 2), ["\uC5F4\uB9B0\uBB38"]);
    // "Hello" and "world" in Thai, written without a space.
    assert.equal(lines("\u0E2A\u0E27\u0E31\u0E2A\u0E14\u0E35\u0E0A\u0E32\u0E27\u0E42\u0E25\u0E01", 7)[0], "\u0E2A\u0E27\u0E31\u0E2A\u0E14\u0E35");
  });

  test("keeps an emoji of several code points in one piece", (): void => {
    const family: string = "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}";
    assert.deepEqual(lines(family + family, 1), [family, family]);
  });

  test("runs a paragraph in the direction of its first letter", (): void => {
    assert.equal(readTextDirection("12. \u05E9\u05DC\u05D5\u05DD abc"), "rtl");
    assert.equal(readTextDirection("\u0645\u0631\u062D\u0628\u0627"), "rtl");
    assert.equal(readTextDirection("abc \u05E9"), "ltr");
    assert.equal(readTextDirection("\u2067\u05E9\u2069 abc"), "ltr");
    assert.equal(readTextDirection("123"), "ltr");
    assert.deepEqual(
      breakTextLines("abc\n\u05E9", (): boolean => true).map(({ direction }: IAutoMovieLayoutText.ITextLine): string => direction),
      ["ltr", "rtl"],
    );
  });

  test("preserves exact ASCII punctuation/quote/hyphen/brace breaking rules across long paragraphs", (): void => {
    assert.deepEqual(lines('(hello) [world] {ok}! "stay" a,b;c/d', 8), [
      "(hello)",
      "[world]",
      "{ok}!",
      '"stay"',
      "a,b;c/d",
    ]);
    assert.deepEqual(lines("x}y", 1), ["x}", "y"]);
    assert.deepEqual(lines("a!b", 1), ["a!", "b"]);
    const longWords: string = Array.from({ length: 120 }, (_, i) => `w${i}`).join(" ");
    const broken: string[] = lines(longWords, 20);
    assert.equal(broken.join(" "), longWords);
    assert.ok(broken.every((line) => line.length <= 20));
  });
});
