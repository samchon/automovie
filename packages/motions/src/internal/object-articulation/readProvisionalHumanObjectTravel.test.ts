import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readProvisionalHumanObjectTravel } from "./readProvisionalHumanObjectTravel";

/**
 * A door hinge written from 0 to 1 s at 10 degrees a second, then in its
 * mirrored coordinate from 2 to 3 s at 100 + t.
 */
const WRITERS: readonly IAutoMovieMotionHumanPerformanceState.IWriter[] = [
  { articulation: "hinge", leader: "hinge", start: 0, end: 1, travel: (t: number): number => 10 * t },
  { articulation: "hingeMirror", leader: "hinge", start: 2, end: 3, travel: (t: number): number => 100 + t },
];

test("reads nothing before any writer begins", () => {
  assert.deepEqual(readProvisionalHumanObjectTravel(WRITERS, -1), {});
});

test("reads the writer within its window and holds its last travel after it", () => {
  assert.deepEqual(readProvisionalHumanObjectTravel(WRITERS, 0.5), { hinge: 5 });
  assert.deepEqual(readProvisionalHumanObjectTravel(WRITERS, 1.5), { hinge: 10 });
});

test("lets a later writer of the same degree replace the earlier coordinate", () => {
  assert.deepEqual(readProvisionalHumanObjectTravel(WRITERS, 2.5), { hingeMirror: 102.5 });
  assert.deepEqual(readProvisionalHumanObjectTravel(WRITERS, 9), { hingeMirror: 103 });
});

test("keeps independent degrees apart and reports no writers as undefined", () => {
  const both: readonly IAutoMovieMotionHumanPerformanceState.IWriter[] = [
    { articulation: "lid", leader: "lid", start: 0, end: 1, travel: (): number => 1 },
    { articulation: "latch", leader: "latch", start: 0.5, end: 1, travel: (): number => 2 },
  ];
  assert.deepEqual(readProvisionalHumanObjectTravel(both, 0.75), { lid: 1, latch: 2 });
  assert.equal(readProvisionalHumanObjectTravel([], 0), undefined);
});
