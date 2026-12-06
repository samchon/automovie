import type { IAutoMovieMotionHumanEnsembleRolePick } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { normalizePick } from "./normalizePick";

describe("normalizePick", () => {
  test("expands a bare rank and a bare index list to their tagged picks", () => {
    assert.deepEqual(normalizePick("flank"), { type: "rank", rank: "flank" });
    assert.deepEqual(normalizePick([2, 0]), { type: "indices", indices: [2, 0] });
    assert.deepEqual(normalizePick([]), { type: "indices", indices: [] });
  });

  test("keeps a tagged pick as given and an absent pick absent", () => {
    const tagged: IAutoMovieMotionHumanEnsembleRolePick = { type: "indices", indices: [1] };
    assert.equal(normalizePick(tagged), tagged);
    assert.equal(normalizePick(undefined), undefined);
  });
});
