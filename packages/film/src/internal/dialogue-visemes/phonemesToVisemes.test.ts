import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { phonemesToVisemes } from "./phonemesToVisemes";
import type {
  AutoMovieViseme,
  IAutoMovieProductionViseme,
} from "@automovie/interface";

describe("phonemesToVisemes", (): void => {
  test("splits a chunk of several phonemes evenly, marks the parts estimated and ends the last on the chunk's end", (): void => {
    assert.deepEqual(phonemesToVisemes({ chunks: [{ phonemes: "map", startSample: 0, endSample: 10 }] }).value, [
      { phoneme: "m", viseme: "PP", startSample: 0, endSample: 10 / 3, estimated: true },
      { phoneme: "a", viseme: "aa", startSample: 10 / 3, endSample: 20 / 3, estimated: true },
      { phoneme: "p", viseme: "PP", startSample: 20 / 3, endSample: 10, estimated: true },
    ]);
  });

  test("takes the time of a phoneme from its own chunk, with its marks and a tie", (): void => {
    assert.deepEqual(
      phonemesToVisemes({
        chunks: [
          { phonemes: "ˈm", startSample: 0, endSample: 700 },
          { phonemes: "aː", startSample: 700, endSample: 3_100 },
          { phonemes: "t͡ʃ", startSample: 3_250, endSample: 4_000 },
        ],
      }).value.map(({ viseme, startSample, endSample, estimated }): unknown[] => [viseme, startSample, endSample, estimated]),
      [["PP", 0, 700, undefined], ["aa", 700, 3_100, undefined], ["CH", 3_250, 4_000, undefined]],
    );
  });

  test("keeps chunk order and emits nothing for a chunk of marks only", (): void => {
    const visemes = phonemesToVisemes({
      chunks: [
        { phonemes: "ˈ", startSample: 0, endSample: 4 },
        { phonemes: "s", startSample: 4, endSample: 8 },
      ],
    }).value;
    assert.deepEqual(visemes, [{ phoneme: "s", viseme: "SS", startSample: 4, endSample: 8 }]);
  });

  test("passes over a chunk whose interval does not increase and names it", (): void => {
    const read = phonemesToVisemes({ chunks: [{ phonemes: "a", startSample: 5, endSample: 5 }, { phonemes: "s", startSample: 5, endSample: 8 }] });
    assert.ok(!read.success);
    assert.deepEqual(read.errors.map(({ path }) => path), ["$input.chunks[0]"]);
    assert.deepEqual(read.value.map(({ viseme }) => viseme), ["SS"]);
  });

  test("IPA phoneme symbols map to the MPEG-4 viseme set by place of articulation, and letters outside the alphabet are passed over", (): void => {
    const rows: [string, AutoMovieViseme][] = [
      ["p", "PP"],
      ["b", "PP"],
      ["m", "PP"],
      ["f", "FF"],
      ["v", "FF"],
      ["θ", "TH"],
      ["ð", "TH"],
      ["t", "DD"],
      ["d", "DD"],
      ["k", "kk"],
      ["ɡ", "kk"],
      ["ŋ", "kk"],
      ["ʃ", "CH"],
      ["ʒ", "CH"],
      ["tʃ", "CH"],
      ["dʒ", "CH"],
      ["s", "SS"],
      ["z", "SS"],
      ["n", "nn"],
      ["l", "nn"],
      ["ɹ", "RR"],
      ["ɑ", "aa"],
      ["æ", "aa"],
      ["ʌ", "aa"],
      ["ɛ", "E"],
      ["ə", "E"],
      ["i", "I"],
      ["ɪ", "I"],
      ["ɔ", "O"],
      ["o", "O"],
      ["u", "U"],
      ["ʊ", "U"],
      ["w", "U"],
    ];
    function map(phonemes: string): IAutoMovieProductionViseme[] {
      return phonemesToVisemes({
        chunks: [{ phonemes, startSample: 0, endSample: 1200 }],
      }).value;
    }
    assert.deepEqual(rows.map(([symbol]: [string, AutoMovieViseme]): string[] =>
        map(symbol).map((v: IAutoMovieProductionViseme): string => v.viseme),
      ), rows.map(([, viseme]: [string, AutoMovieViseme]): string[] => [viseme]), "each IPA row maps to its MPEG-4 viseme");

    assert.deepEqual([map("t͡ʃ").length, map("d͡ʒ").length, map("ʧ").length, map("ʤ").length], [1, 1, 1, 1], "tie-bar and ligature affricates are one phoneme");

    const marked: IAutoMovieProductionViseme[] = map("ˈɑː ˌm");
    assert.deepEqual(marked.map((v: IAutoMovieProductionViseme): [string, string, number] => [
        v.phoneme,
        v.viseme,
        v.endSample - v.startSample,
      ]), [
        ["ɑ", "aa", 600],
        ["m", "PP", 600],
      ], "stress, length and whitespace take no share");

    const wrong = phonemesToVisemes({ chunks: [{ phonemes: "hAlo", startSample: 0, endSample: 1200 }] });
    assert.ok(!wrong.success);
    assert.deepEqual(wrong.errors.map(({ path, value }) => [path, value]), [["$input.chunks[0].phonemes", "A"]]);
    assert.deepEqual(wrong.value.map(({ phoneme }) => phoneme), ["h", "l", "o"], "the other letters keep their mouths");
  });

  test("shares chunk samples equally across timed phonemes", (): void => {
    const timed = phonemesToVisemes({
      chunks: [{ phonemes: "pa", startSample: 0, endSample: 100 }],
    }).value;
    assert.deepEqual(
      timed.map((row) => [row.phoneme, row.startSample, row.endSample]),
      [
        ["p", 0, 50],
        ["a", 50, 100],
      ],
      "shares",
    );
  });
});
