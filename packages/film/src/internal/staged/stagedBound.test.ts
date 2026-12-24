import type {
  IAutoMovieShotMoment, IAutoMovieStagedInstant, IAutoMovieStagedMotion, IAutoMovieStagingReport,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { absentSpans } from "./absentSpans";
import { stagedBound } from "./stagedBound";

const instants: readonly IAutoMovieStagedInstant[] = [
  { statement: { path: ["round", "turn"], passes: [0] }, second: 2 },
  { statement: { path: ["round", "turn"], passes: [1] }, second: 5 },
];
const motion = { type: "staged-motion", interval: { start: 0, end: 6 }, instants, events: [] } as unknown as IAutoMovieStagedMotion;
const report = { type: "staging-report", statements: [] } as unknown as IAutoMovieStagingReport;

function moment(offset: number): Omit<IAutoMovieShotMoment, "location"> {
  return { type: "moment", path: ["round", "turn"], passes: [-1], side: "at", offset };
}

test("a moment moves by its offset and stays inside the staging", (): void => {
  // The last pass turns at 5 s.
  assert.deepEqual(stagedBound({ motion, report }, moment(-1.5)), { success: true, value: 3.5 });
  assert.deepEqual(stagedBound({ motion, report }, moment(1)), { success: true, value: 6 });
  const late: ReturnType<typeof stagedBound> = stagedBound({ motion, report }, moment(1.5));
  assert.ok(!late.success);
  assert.match(late.errors[0]!.reason, /comes at 5 s and the offset leads to 6\.5 s/);
  assert.deepEqual(late.errors[0]!.segments, ["offset"]);
});

test("a scene with a staging has no instant and no cue of a performance", (): void => {
  const found: ReturnType<typeof stagedBound> =
    stagedBound({ motion, report }, { type: "cue", track: "stage", event: "bell", index: 0, offset: 0 });
  assert.ok(!found.success);
  assert.match(found.errors[0]!.reason, /names a staging/);
});

test("a body is absent before, between and after the times of its existence", (): void => {
  const exists = [{ start: 1, end: 2 }, { start: 3, end: 5 }];
  assert.deepEqual(absentSpans(exists, { start: 0, end: 6 }),
    [{ start: 0, end: 1 }, { start: 2, end: 3 }, { start: 5, end: 6 }]);
  assert.deepEqual(absentSpans(exists, { start: 3, end: 5 }), []);
  assert.deepEqual(absentSpans(exists, { start: 3.5, end: 5.5 }), [{ start: 5, end: 5.5 }]);
  assert.deepEqual(absentSpans([], { start: 3, end: 5 }), [{ start: 3, end: 5 }]);
});
