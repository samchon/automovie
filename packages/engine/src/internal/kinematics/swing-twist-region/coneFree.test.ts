import type { IAutoMovieJointConstraint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { coneFree } from "./coneFree";

const BOX: IAutoMovieJointConstraint = {
  flexion: { min: -30, max: 30 },
  abduction: { min: -30, max: 30 },
  twist: null,
};

describe("coneFree", () => {
  test("is free without a swing cone", () => {
    assert.equal(coneFree(BOX), true);
  });

  test("is not free when the cone bounds an unbounded axis", () => {
    assert.equal(coneFree({ ...BOX, flexion: null, swingDeg: 90 }), false);
  });

  test("is free when the box's widest corner lies inside the cone", () => {
    // The corner (30, 30) swings 2 acos(cos^2 15) = 42.27 degrees.
    assert.equal(coneFree({ ...BOX, swingDeg: 43 }), true);
    assert.equal(coneFree({ ...BOX, swingDeg: 42 }), false);
  });

  test("reads a range past an odd half turn as reaching every cosine", () => {
    assert.equal(coneFree({ ...BOX, flexion: { min: 0, max: 400 }, swingDeg: 179 }), false);
  });
});
