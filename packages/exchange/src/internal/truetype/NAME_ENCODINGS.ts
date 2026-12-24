/**
 * Encodings of name records by platform and encoding identifier, as labels of the
 * Encoding Standard. A record with another identifier has no decoder there and is skipped.
 *
 * @reference OpenType specification, "name", Platform, encoding and language IDs,
 * https://learn.microsoft.com/typography/opentype/spec/name
 * @reference WHATWG, "Encoding Standard", 4.2 "Names and labels",
 * https://encoding.spec.whatwg.org/#names-and-labels
 */
export const NAME_ENCODINGS: Readonly<
  Record<number, Readonly<Record<number, string>>>
> = {
  0: {
    0: "utf-16be",
    1: "utf-16be",
    2: "utf-16be",
    3: "utf-16be",
    4: "utf-16be",
  },
  1: {
    0: "macintosh",
    1: "shift_jis",
    2: "big5",
    3: "euc-kr",
    7: "x-mac-cyrillic",
    25: "gbk",
  },
  3: {
    0: "utf-16be",
    1: "utf-16be",
    2: "shift_jis",
    3: "gbk",
    4: "big5",
    5: "euc-kr",
    10: "utf-16be",
  },
};
