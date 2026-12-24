import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { valid } from "./valid";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";

const extent: IAutoMovieViewSectionField.IStationJet = [2, 0, 0];
const shoulder: IAutoMovieViewSectionField.IStationJet = [0.4, 0, 0];
const good: IAutoMovieLoftViewRead.IJets = {
  extents: [extent, extent, extent, extent],
  shoulders: [shoulder, shoulder, shoulder, shoulder],
};

describe("valid", () => {
  test("admits four positive extents and four interior shoulders", () => {
    assert.equal(valid(good), true);
  });

  test("refuses chain inputs", () => {
    assert.equal(valid({ ...good, touch: [extent, extent, extent, extent] }), false);
  });

  test("refuses a wrong count or jet size", () => {
    assert.equal(valid({ ...good, extents: [extent, extent, extent] }), false);
    assert.equal(valid({ ...good, shoulders: [shoulder, shoulder, shoulder, shoulder, shoulder] }), false);
    assert.equal(
      valid({ ...good, extents: [extent, extent, extent, [2, 0] as unknown as IAutoMovieViewSectionField.IStationJet] }),
      false,
    );
  });

  test("refuses a closed extent or a boundary shoulder", () => {
    assert.equal(valid({ ...good, extents: [extent, [0, 0, 0], extent, extent] }), false);
    for (const v of [0, 1])
      assert.equal(valid({ ...good, shoulders: [shoulder, shoulder, [v, 0, 0], shoulder] }), false, `${v}`);
  });
});
