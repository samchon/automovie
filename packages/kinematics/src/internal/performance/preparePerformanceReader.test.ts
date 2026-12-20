import type {
  IAutoMovieMotionOccurrence,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePerformanceReader } from "./preparePerformanceReader";

test("samples include the closing pose and events exclude its boundary", () => {
  const occurrence: IAutoMovieMotionOccurrence = { root: "idle", path: ["wait"], iterations: [] };
  const calls: number[] = [];
  const reader: Reader = preparePerformanceReader({
    actions: [], cues: [], custody: [], contacts: [], interactions: [], simulations: [],
    events: [0, 1, 2].map((filmSecond) => ({
      performer: "a", anchor: "wait", occurrence, name: "beat", filmSecond,
    })),
  }, { start: 1, end: 2 }, ({ filmSecond }) => {
    calls.push(filmSecond);
    return { success: true, value: { filmSecond, performers: [], shapes: [], flights: [], effects: [], inHand: [] } };
  });
  assert.deepEqual(reader.events.map((row) => row.filmSecond), [1]);
  assert.ok(!reader.read({ filmSecond: 1, side: "left" }).success);
  assert.ok(!reader.read({ filmSecond: 2, side: "right" }).success);
  assert.ok(!reader.read({ filmSecond: Infinity }).success);
  const batch: ReturnType<Reader["batch"]> = reader.batch([{ filmSecond: 2 }, { filmSecond: 1 }, { filmSecond: 2 }]);
  assert.deepEqual(calls, [2, 1]);
  assert.deepEqual(batch[0], batch[2]);
  assert.notEqual(batch[0]?.value, batch[2]?.value);
  assert.ok(!reader.soft("missing", { filmSecond: 1 }).success);
});
