import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { prepareStill } from "./prepareStill";

import { standingPerformanceState } from "../../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

test("holds a keyed person still only before their first segment's entry", async () => {
  // Two one-second stands over [0, 2], each keying the pose it holds.
  const { state }: standingPerformanceState.IResult = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const still: (from: number, to: number) => boolean = prepareStill(person, person.segments);
  assert.equal(still(-1, -0.5), true);
  assert.equal(still(-1, 0), false);
  assert.equal(still(0.2, 0.4), false);
  // A keyed segment's pose stays live past its end.
  assert.equal(still(2, 3), false);
});

test("holds a person still past the end of every segment without keys or inputs", async () => {
  const { state }: standingPerformanceState.IResult = await standingPerformanceState();
  const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const quiet: IAutoMovieMotionHumanSegment[] = person.segments.map(
    (segment: IAutoMovieMotionHumanSegment): IAutoMovieMotionHumanSegment => ({
      ...segment,
      motion: { ...segment.motion, inputs: [] },
      composed: { ...segment.composed, motion: { ...segment.composed.motion, tracks: [] } },
    }),
  );
  const last: IAutoMovieMotionHumanSegment = quiet[quiet.length - 1]!;
  const end: number = last.offset + last.motion.end;
  const still: (from: number, to: number) => boolean = prepareStill(person, quiet);
  assert.equal(still(0.2, 0.4), false);
  // A span may touch a segment's end but not its entry.
  assert.equal(still(end, end + 1), true);
  assert.equal(still(end - 0.1, end + 1), false);
});

test("holds a person without segments still at any time", async () => {
  const { state }: standingPerformanceState.IResult = await standingPerformanceState();
  assert.equal(prepareStill(state.people[0]!, [])(0, 2), true);
});
