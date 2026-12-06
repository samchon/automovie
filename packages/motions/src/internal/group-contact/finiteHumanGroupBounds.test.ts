import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { finiteHumanGroupBounds } from "./finiteHumanGroupBounds";

const BOX: IAutoMoviePhysicalShapeBounds.IResult = {
  min: { x: -1, y: 0, z: 2 },
  max: { x: 1, y: 3, z: 2 },
};

describe("finiteHumanGroupBounds", () => {
  test("keeps an ordered finite box, a flat one included, as the same object", () => {
    assert.equal(finiteHumanGroupBounds(BOX), BOX);
  });

  test("leaves an inverted or unbounded box to the leaf reads", () => {
    const cases: IAutoMoviePhysicalShapeBounds.IResult[] = [
      { min: { ...BOX.min, x: 2 }, max: BOX.max },
      { min: BOX.min, max: { ...BOX.max, y: -1 } },
      { min: { ...BOX.min, z: -Infinity }, max: BOX.max },
      { min: BOX.min, max: { ...BOX.max, x: Infinity } },
      { min: { ...BOX.min, y: NaN }, max: BOX.max },
    ];
    for (const box of cases) assert.equal(finiteHumanGroupBounds(box), undefined);
  });
});
