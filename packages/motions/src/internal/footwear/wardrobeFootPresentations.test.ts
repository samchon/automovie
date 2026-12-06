import type { AutoMovieHumanSide } from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../../tooling/test-runner/src/support/unit";
import type { IWardrobeFootPresentation } from "./IWardrobeFootPresentation";
import { wardrobeFootPresentations } from "./wardrobeFootPresentations";

/**
 * Seated knee flexion while donning footwear, degrees: mean and standard
 * deviation per working foot (Hyodo et al. 2017, Braz J Phys Ther 21:159,
 * Table 2, tasks 6 and 7).
 */
const KNEE: Readonly<Record<AutoMovieHumanSide, readonly [number, number]>> = {
  left: [78, 9],
  right: [77, 9],
};

/** Hip abduction in the same seated reach, degrees: mean and deviation (task 7). */
const ABDUCTION: readonly [number, number] = [11, 9];

const CASES: readonly (readonly [AutoMovieHumanSide, AutoMovieHumanSide])[] = [
  ["left", "left"],
  ["left", "right"],
  ["right", "right"],
  ["right", "left"],
];

describe("wardrobeFootPresentations", () => {
  test("spans the studied knee flexion at its mean and one deviation either side", () => {
    for (const [foot, hand] of CASES) {
      const [mean, deviation] = KNEE[foot];
      const knees: number[] = [
        ...new Set(kneesOf(wardrobeFootPresentations(foot, hand))),
      ].sort((a, b): number => a - b);
      assert.deepStrictEqual(knees, [mean - deviation, mean, mean + deviation]);
    }
  });

  test("tightens first for the same-side hand and extends first across the body", () => {
    for (const [foot, hand] of CASES) {
      const [mean, deviation] = KNEE[foot];
      const order: number[] = [
        ...new Set(kneesOf(wardrobeFootPresentations(foot, hand))),
      ];
      assert.deepStrictEqual(
        order,
        hand === foot
          ? [mean, mean + deviation, mean - deviation]
          : [mean - deviation, mean, mean + deviation],
      );
    }
  });

  test("tries the studied abduction before one deviation narrower or wider", () => {
    const [mean, deviation] = ABDUCTION;
    for (const [foot, hand] of CASES) {
      const presentations: IWardrobeFootPresentation[] =
        wardrobeFootPresentations(foot, hand);
      // Each knee keeps both abductions, the mean first: narrower for the
      // hand on the working foot's side, wider for the cross-body hand.
      const alternative: number =
        hand === foot ? mean - deviation : mean + deviation;
      assert.equal(presentations.length, 6);
      for (let row: number = 0; row < presentations.length; row += 2) {
        assert.equal(presentations[row]!.knee, presentations[row + 1]!.knee);
        assert.equal(presentations[row]!.abduction, mean);
        assert.equal(presentations[row + 1]!.abduction, alternative);
      }
    }
  });

  test("leaves every lean to the footing's own wrist targets", () => {
    for (const [foot, hand] of CASES)
      for (const presentation of wardrobeFootPresentations(foot, hand)) {
        assert.equal(presentation.lean, "auto");
        assert.equal(presentation.raised, undefined);
      }
  });
});

function kneesOf(presentations: readonly IWardrobeFootPresentation[]): number[] {
  return presentations.map(({ knee }): number => knee);
}
