import type { IAutoMovieScheduleEntry } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { checkTail } from "./checkTail";

function entry(index: number, start: number, end: number): IAutoMovieScheduleEntry {
  return { index, subject: "ann", intent: { subject: "ann", capability: "walk" }, start, end };
}

/** Two retained actions ending at 2 s, then the tail. */
function schedule(tail: number): { schedule: { entries: IAutoMovieScheduleEntry[]; end: number } } {
  return { schedule: { entries: [entry(0, 0, 1), entry(1, 1, 2), entry(2, tail, 3)], end: 3 } };
}

test("admits a tail whose first action starts exactly at the join", () => {
  assert.doesNotThrow((): void => checkTail(schedule(2), 2, 2));
});

test("refuses a tail offset back into the retained groups or with no action", () => {
  assert.throws((): void => checkTail(schedule(1.5), 2, 2), /tail must start at the join/);
  assert.throws((): void => checkTail(schedule(2), 3, 2), /tail must start at the join/);
});
