import type { IAutoMovieDesignSourceFrame } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { designFrameScale } from "./designFrameScale";

void test("reads the settled candidate's metres per unit, or null when none is settled or found", (): void => {
  const frame = {
    scale: "s50",
    scaleCandidates: [{ id: "s100", metersPerUnit: 0.1 }, { id: "s50", metersPerUnit: 0.05 }],
  } as IAutoMovieDesignSourceFrame;
  assert.equal(designFrameScale(frame), 0.05);
  assert.equal(designFrameScale({ ...frame, scale: null }), null);
  assert.equal(designFrameScale({ ...frame, scale: "s20" }), null);
});
