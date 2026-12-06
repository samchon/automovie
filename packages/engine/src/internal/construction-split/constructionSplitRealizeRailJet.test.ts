import type { IAutoMovieConstructionSkinCut } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionSplitRealizeRailJet } from "./constructionSplitRealizeRailJet";

describe("constructionSplitRealizeRailJet", () => {
  test("reads the one station with zero derivatives without a cut", () => {
    const jet = constructionSplitRealizeRailJet({ station: 7, at: (): number => 7 });
    assert.deepEqual(jet(0), [7, 0, 0]);
    assert.deepEqual(jet(2), [7, 0, 0]);
  });

  test("reads the cut's own jet", () => {
    const cut: IAutoMovieConstructionSkinCut.ICut = {
      at: (psi: number): [number, number, number] => [5 + psi * psi, 2 * psi, 2],
      reach: [5, 9],
    };
    const jet = constructionSplitRealizeRailJet({ station: 7, at: (psi: number): number => 5 + psi * psi, cut });
    assert.equal(jet, cut.at);
    assert.deepEqual(jet(2), [9, 4, 2]);
  });
});
