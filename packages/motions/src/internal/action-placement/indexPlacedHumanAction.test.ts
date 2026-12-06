import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { standingPerformanceState } from "../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanPerformanceIndex } from "./IHumanPerformanceIndex";
import { createHumanPerformanceIndex } from "./createHumanPerformanceIndex";
import { indexPlacedHumanAction } from "./indexPlacedHumanAction";

test("keeps the first action at each entry per role, counts every placement and the latest anchor", async () => {
  const { state } = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const take: IAutoMovieMotionHumanSegment = { ...person.segments[0]!, entry: 7, id: "lift" };
  const duplicate: IAutoMovieMotionHumanSegment = { ...take, end: take.end + 1 };
  const riding: IAutoMovieMotionHumanSegment.IOverlay = { ...take, channels: [] };
  const first: IAutoMovieMotionHumanPerformanceState.IPlacedSubject = { ...take, subject: "actor" };
  const latest: IAutoMovieMotionHumanPerformanceState.IPlacedSubject = { ...duplicate, subject: "actor" };
  const index: IHumanPerformanceIndex = createHumanPerformanceIndex();

  indexPlacedHumanAction({ index }, person, take, false, first);
  indexPlacedHumanAction({ index }, person, duplicate, false, latest);
  indexPlacedHumanAction({ index }, person, riding, true, undefined);

  assert.equal(index.actions.get(person)?.segments.get(7), take);
  assert.equal(index.actions.get(person)?.overlays.get(7), riding);
  assert.equal(index.actions.get(person)?.occurrences.get("lift"), 3);
  assert.equal(index.anchors.get("lift"), latest);
  assert.deepEqual([...index.anchors.keys()], ["lift"]);
});
