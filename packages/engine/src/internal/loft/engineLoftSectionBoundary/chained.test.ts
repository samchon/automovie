import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieLoftViewRead, IAutoMovieViewSectionField } from "@automovie/interface";

import { chained } from "./chained";

const flat: IAutoMovieViewSectionField.IStationJet = [1, 0, 0];
const plain: IAutoMovieLoftViewRead.IJets = {
  extents: [flat, flat, flat, flat],
  shoulders: [flat, flat, flat, flat],
};

describe("chained", () => {
  test("tells four-quarter inputs apart from chain inputs", () => {
    assert.equal(chained(plain), false);
    assert.equal(chained({ ...plain, touch: [flat, flat, flat, flat] }), true);
    assert.equal(chained({ ...plain, splits: [[flat], [flat], [flat], [flat]] }), true);
    assert.equal(chained({ ...plain, pieces: [[], [], [], []] }), true);
  });
});
