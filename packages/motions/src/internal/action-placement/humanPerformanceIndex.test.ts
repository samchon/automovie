import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { standingPerformanceState } from "../../../../../test/src/features/internal/fixtures/standingPerformanceState";
import { assert, test } from "../../../../../test/src/support/unit";
import {
  bindHumanPerformanceIndex,
  countPlacedHumanActionOccurrences,
  getHumanPerformanceIndex,
  indexPlacedHumanAction,
} from "./humanPerformanceIndex";

test("keeps the first entry in each placement role and the latest supplied anchor", async () => {
  const { state: prepared } = await standingPerformanceState();
  const state: IAutoMovieMotionHumanPerformanceState = { ...prepared };
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const take: IAutoMovieMotionHumanSegment = {
    ...person.segments[0]!,
    entry: 7,
    id: "lift",
  };
  const duplicate: IAutoMovieMotionHumanSegment = {
    ...take,
    end: take.end + 1,
  };
  const riding: IAutoMovieMotionHumanSegment.IOverlay = {
    ...take,
    channels: [],
  };
  const first: IAutoMovieMotionHumanPerformanceState.IPlacedSubject = {
    ...take,
    subject: "actor",
  };
  const latest: IAutoMovieMotionHumanPerformanceState.IPlacedSubject = {
    ...duplicate,
    subject: "actor",
  };

  const index = bindHumanPerformanceIndex(state);
  indexPlacedHumanAction(state, person, take, false, first);
  indexPlacedHumanAction(state, person, duplicate, false, latest);
  indexPlacedHumanAction(state, person, riding, true, undefined);

  assert.equal(getHumanPerformanceIndex(state), index);
  assert.equal(index.actions.get(person)?.segments.get(7), take);
  assert.equal(index.actions.get(person)?.overlays.get(7), riding);
  assert.equal(index.anchors.get("lift"), latest);
  assert.equal(countPlacedHumanActionOccurrences(state, person, "lift"), 3);
  assert.equal(countPlacedHumanActionOccurrences(state, person, "sit"), 0);
});

test("counts the actions in a structural view using that view's collections", async () => {
  const { state } = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const primary: IAutoMovieMotionHumanSegment = {
    ...person.segments[0]!,
    id: "lift",
  };
  const overlay: IAutoMovieMotionHumanSegment.IOverlay = {
    ...primary,
    channels: [],
  };
  const marker: IAutoMovieMotionHumanSegment = {
    ...person.segments[1]!,
    id: "wait",
  };
  const replacement: IAutoMovieMotionHumanSegment.IPerson = {
    ...person,
    segments: [primary, marker],
    overlays: [overlay],
  };
  const view: IAutoMovieMotionHumanPerformanceState = {
    ...state,
    people: [replacement],
  };

  indexPlacedHumanAction(view, replacement, marker, false, undefined);

  assert.equal(getHumanPerformanceIndex(view), undefined);
  assert.equal(countPlacedHumanActionOccurrences(view, replacement, "lift"), 2);
  assert.equal(countPlacedHumanActionOccurrences(view, replacement, "wait"), 1);
  assert.equal(countPlacedHumanActionOccurrences(view, replacement, "other"), 0);
});
