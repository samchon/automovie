import type { IAutoMovieDialogueMouth, IAutoMovieDialogueMouthTrack, IAutoMovieHumanVisemeWeights } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sampleDialogueMouth } from "./sampleDialogueMouth";

describe("sampleDialogueMouth", (): void => {
  test("one actor's dialogue mouth is read from the film's mouth track at any second", (): void => {
    const track: IAutoMovieDialogueMouthTrack = {
      fps: 24,
      lines: [
        {
          line: "ann-1",
          actor: "ann",
          startFrame: 10,
          endFrame: 16,
          jaw: [0, 6, 12, 3, 3, 3],
          ranges: [
            { startFrame: 10, endFrame: 12, viseme: "PP" },
            { startFrame: 12, endFrame: 16, viseme: "aa" },
          ],
        },
        {
          line: "bob-1",
          actor: "bob",
          startFrame: 10,
          endFrame: 13,
          jaw: [0, 6, 12],
          ranges: null,
        },
        {
          line: "ann-2",
          actor: "ann",
          startFrame: 15,
          endFrame: 18,
          jaw: [9, 9, 9],
          ranges: null,
        },
      ],
    };
    function at(actor: string, frame: number): IAutoMovieDialogueMouth {
      return sampleDialogueMouth({
        track,
        actor,
        seconds: frame / 24,
      });
    }
    function heaviest(weights: IAutoMovieHumanVisemeWeights): string {
      return Object.entries(weights).reduce(
        (best: [string, number], entry: [string, number | undefined]) =>
          (entry[1] ?? 0) > best[1] ? [entry[0], entry[1] ?? 0] : best,
        ["", -1],
      )[0];
    }
    function silent(mouth: IAutoMovieDialogueMouth): boolean {
      return (
        mouth.jaw === 0 &&
        JSON.stringify(mouth.visemes) === JSON.stringify({ sil: 1 })
      );
    }

    assert.equal(
      silent(at("ann", 9)) && silent(at("carol", 11)),
      true,
      "outside every line the mouth is closed and sets no channel",
    );
    assert.equal(
      at("ann", 11).jaw === 6 &&
        at("ann", 11.5).jaw === 6 &&
        at("ann", 12).jaw === 12,
      true,
      "the jaw is the opening of the frame holding the second",
    );
    assert.deepEqual(
      [heaviest(at("ann", 11).visemes), heaviest(at("ann", 14).visemes)],
      ["PP", "aa"],
      "a phoneme-driven line closes the lips on its bilabial and opens on its vowel",
    );
    const half: IAutoMovieDialogueMouth = at("bob", 11);
    assert.equal(
      nclose(half.visemes.aa ?? -1, 0.5) &&
        nclose(half.visemes.sil ?? -1, 0.5) &&
        silent(at("bob", 10)) &&
        nclose(at("bob", 12).visemes.aa ?? -1, 1),
      true,
      "an envelope line opens aa by the jaw's share of the maximum speech opening",
    );
    const handed: IAutoMovieDialogueMouth = at("ann", 15);
    assert.equal(
      at("ann", 14).jaw === 3 &&
        handed.jaw === 9 &&
        nclose(handed.visemes.aa ?? -1, 0.75) &&
        nclose(handed.visemes.sil ?? -1, 0.25),
      true,
      "the later-starting line of one actor speaks from its start",
    );
    assert.equal(
      JSON.stringify(at("ann", 12.25)) === JSON.stringify(at("ann", 12.25)),
      true,
      "sampling is repeatable",
    );
  });
});
