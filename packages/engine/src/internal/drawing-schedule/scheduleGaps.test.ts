import type { IAutoMovieDrawingGap, IAutoMovieDrawingScheduleRow } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { scheduleGaps } from "./scheduleGaps";

const row = (basis: IAutoMovieDrawingScheduleRow["basis"], count: number): IAutoMovieDrawingScheduleRow => ({ basis, count }) as IAutoMovieDrawingScheduleRow;
const subjects = (gaps: readonly IAutoMovieDrawingGap[]): string[] => gaps.map((gap: IAutoMovieDrawingGap): string => gap.subject);

void test("counts every occurrence of the unmeasured rows", (): void => {
  const gaps: IAutoMovieDrawingGap[] = scheduleGaps("opening", [row("unmeasured", 3), row("profile", 2), row("unmeasured", 1)]);
  assert.deepEqual(subjects(gaps), ["opening-geometry", "opening-performance"]);
  assert.match(gaps[0]!.reason, /^4 opening\(s\) have no geometry to measure/);
});

void test("states the space subject's fit-out and enclosure gaps in subject order", (): void => {
  const gaps: IAutoMovieDrawingGap[] = scheduleGaps("space", [row("unmeasured", 2)]);
  assert.deepEqual(subjects(gaps), ["space-enclosure", "space-fit-out", "space-geometry"]);
  assert.match(gaps[2]!.reason, /^2 space\(s\) state no volume/);
});

void test("states only traversal performance for measured connectors", (): void => {
  assert.deepEqual(subjects(scheduleGaps("connector", [row("profile", 1)])), ["traversal-performance"]);
});
