import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieLayoutText } from "@automovie/interface";
import { makeRng } from "../test/engine/makeRng";
import { breakTextLines } from "./breakTextLines";
import { prepareTextLines } from "./prepareTextLines";
import { readTextDirection } from "./readTextDirection";
import { trimTextLine } from "./trimTextLine";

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

  // Each row states the pieces that the named rule of Annex #14 leaves, read off the annex and not the source.
  const RULES: readonly (readonly [rule: string, text: string, pieces: readonly string[]])[] = [
    ["LB8 after a zero width space", "a\u200B\u200Bb", ["a", "b"]],
    ["LB8 before a closing bracket", "a \u200B)", ["a", ")"]],
    ["LB13 without a zero width space", "a )", ["a )"]],
    ["LB13 before an exclamation mark", "a !", ["a !"]],
    ["LB15a and LB15b around spaced quotation marks", "x \u00AB y \u00BB z", ["x", "\u00AB y \u00BB", "z"]],
    ["LB15c before a decimal point", "a .5", ["a", ".5"]],
    ["LB15d before a full stop", "a . b", ["a .", "b"]],
    ["LB16 between a closing mark and a small kana", "\u3042\u300D \u30FC\u3044", ["\u3042\u300D \u30FC", "\u3044"]],
    ["LB18 before a small kana elsewhere", "\u3042 \u30FC", ["\u3042", "\u30FC"]],
    ["LB17 between dashes", "a\u2014\u2014b", ["a", "\u2014\u2014", "b"]],
    ["LB17 between spaced dashes", "a\u2014 \u2014b", ["a", "\u2014 \u2014", "b"]],
    ["LB19 beside Latin letters", "a\u201Cb\u201Dc", ["a\u201Cb\u201Dc"]],
    ["LB19a between ideographs", "\u6771\u201C\u4EAC\u201D\u5854", ["\u6771", "\u201C\u4EAC\u201D", "\u5854"]],
    ["LB19 beside Hangul, tailored to break at spaces","\uAC00\u201C\uB098\u201D\uB2E4", ["\uAC00\u201C\uB098\u201D\uB2E4"]],
    ["LB20a behind a hyphen that opens a word", "a -b", ["a", "-b"]],
    ["LB21 behind a hyphen inside a word", "a-b", ["a-", "b"]],
    ["LB21a behind a Hebrew letter and a hyphen", "\u05D0-b", ["\u05D0-b"]],
    ["LB21a between Hebrew letters", "\u05D0-\u05D1", ["\u05D0-", "\u05D1"]],
    ["LB21b before a Hebrew letter", "a/\u05D0", ["a/\u05D0"]],
    ["LB13 before a slash", "a/b", ["a/", "b"]],
    ["LB22 before an ellipsis", "\u6771\u2026\u5854", ["\u6771\u2026", "\u5854"]],
    ["LB22 between letters", "a\u2026b", ["a\u2026", "b"]],
    ["LB23a before a percent sign", "\u6771%", ["\u6771%"]],
    ["LB23a behind a dollar sign", "$\u6771", ["$\u6771"]],
    ["LB25 behind a bracketed number", "(5)%", ["(5)%"]],
    ["LB25 behind a decimal point", "5.%", ["5.%"]],
    ["LB30 behind a bracketed letter", "(a)%", ["(a)", "%"]],
    ["LB28a across a virama", "\u1B13\u1B44\u1B13", ["\u1B13\u1B44\u1B13"]],
    ["LB28a between aksaras", "\u1B13\u1B13", ["\u1B13", "\u1B13"]],
    ["LB28a before a closing consonant", "\u1BC2\u1BD4\u1BF2", ["\u1BC2\u1BD4\u1BF2"]],
    ["LB28a without a closing consonant", "\u1BC2\u1BD4", ["\u1BC2", "\u1BD4"]],
  ];
  test.each(RULES)("%s", (_rule: string, text: string, pieces: readonly string[]): void => {
    assert.deepEqual(lines(text, 0), pieces);
  });

  test("lines of words agree with a greedy fill, and prepared breaks agree at every width", (): void => {
    const random: () => number = makeRng(0x7784);
    for (let round: number = 0; round < 40; ++round) {
      const words: string[] = Array.from({ length: 1 + Math.floor(12 * random()) },
        (): string => "abcdefgh".slice(0, 1 + Math.floor(8 * random())));
      const prepared = prepareTextLines(words.join(" "));
      for (let most: number = 1; most <= 24; ++most) {
        const expected: string[] = [];
        for (const word of words) {
          const joined: string = `${expected.at(-1) ?? ""} ${word}`;
          if (expected.length !== 0 && joined.length <= most) expected[expected.length - 1] = joined;
          else expected.push(word);
        }
        assert.deepEqual(prepared(({ text }): boolean => text.length <= most).map(({ text }) => text), expected);
        assert.deepEqual(lines(words.join(" "), most), expected);
      }
    }
  });

  test("one search for breaks serves every width, where separate calls need one each", (): void => {
    const own = Intl.Segmenter.prototype.segment;
    let searches: number = 0;
    Intl.Segmenter.prototype.segment = function (this: Intl.Segmenter, input: string): Intl.Segments {
      ++searches;
      return own.call(this, input);
    };
    try {
      for (const widths of [8, 16]) {
        const fits = Array.from({ length: widths }, (_, at: number) =>
          ({ text }: IAutoMovieLayoutText.ITextLine): boolean => text.length <= at);
        searches = 0;
        const prepared = prepareTextLines("one two three four");
        const shared = fits.map((fit) => prepared(fit));
        assert.equal(searches, 1);
        searches = 0;
        const separate = fits.map((fit) => breakTextLines("one two three four", fit));
        assert.equal(searches, widths);
        assert.deepEqual(shared, separate);
      }
    } finally {
      Intl.Segmenter.prototype.segment = own;
    }
  });

  test("each piece is trimmed once, where trimming the line at each piece reads a square", (): void => {
    const own = String.prototype.replace;
    let read: number = 0;
    String.prototype.replace = function (this: string, ...given: unknown[]): string {
      read += this.length;
      return Reflect.apply(own, this, given);
    };
    try {
      for (const count of [64, 128]) {
        const words: string[] = Array.from({ length: count }, (): string => "abcdef");
        const text: string = words.join(" ");
        read = 0;
        breakTextLines(text, (): boolean => true);
        // One replacement takes out the zero width spaces and three trim the end.
        const bound: number = 4 * text.length;
        assert.ok(read > 0 && read <= bound, `${read} of ${bound}`);
        read = 0;
        for (let at: number = 1; at <= count; ++at) trimTextLine(words.slice(0, at).join(" "));
        assert.ok(read > bound, `${read} of ${bound}`);
      }
    } finally {
      String.prototype.replace = own;
    }
  });
});
