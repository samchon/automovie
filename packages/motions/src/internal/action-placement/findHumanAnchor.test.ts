import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import { standingPerformanceState } from "../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanPerformanceIndex } from "./IHumanPerformanceIndex";
import { createHumanPerformanceIndex } from "./createHumanPerformanceIndex";
import { findHumanAnchor } from "./findHumanAnchor";

test("reads the anchor the index last placed under an id and none for another", async () => {
  const { state } = await standingPerformanceState();
  const placed: IAutoMovieMotionHumanPerformanceState.IPlacedSubject = {
    ...state.people[0]!.segments[0]!,
    id: "wave",
    subject: "actor",
  };
  const index: IHumanPerformanceIndex = createHumanPerformanceIndex();
  index.anchors.set("wave", placed);
  assert.equal(findHumanAnchor({ index }, "wave"), placed);
  assert.equal(findHumanAnchor({ index }, "bow"), undefined);
});
