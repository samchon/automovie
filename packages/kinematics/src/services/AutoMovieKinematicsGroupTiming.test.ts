import type { IAutoMovieMotionInterval, IAutoMovieStagedEvent, IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsGroupTiming } from "./AutoMovieKinematicsGroupTiming";

const event = (kind: IAutoMovieStagedEvent["kind"], second: number, path: readonly string[], passes: readonly number[]): IAutoMovieStagedEvent => ({
  kind, second, statement: { path, passes }, bodies: new Int32Array(), relation: -1, normal: null, point: null, impulse: null, speed: null,
});

describe("When a group of statements lasts", (): void => {
  const events: readonly IAutoMovieStagedEvent[] = [
    event("begin", 1, ["blow", "push"], [0]), event("impact", 1.4, ["blow", "hit"], [0]), event("end", 1.6, ["blow", "lean"], [0]),
    event("begin", 3, ["blow", "push"], [1]), event("impact", 3.4, ["blow", "hit"], [1]), event("end", 9, ["blow", "push"], [0]),
  ];
  const instants: IAutoMovieStagedMotion["instants"] = [
    { statement: { path: ["blow", "begin"], passes: [0] }, second: 0.5 }, { statement: { path: ["blow", "end"], passes: [0] }, second: 2 },
    { statement: { path: ["blow", "deep", "end"], passes: [1] }, second: 8 },
  ];
  const read = (path: readonly string[], passes: readonly number[], named: IAutoMovieStagedMotion["instants"] = instants): IAutoMovieMotionInterval | null =>
    AutoMovieKinematicsGroupTiming.read({ motion: { events, instants: named }, group: { path, passes }, open: [["blow", "push"]] });

  test("its own instants count before everything below it", (): void => {
    assert.deepEqual(read(["blow"], [0]), { start: 0.5, end: 2 });
  });

  test("without them it lasts from the first to the last event, and an open statement does not lengthen it", (): void => {
    assert.deepEqual(read(["blow"], [0], []), { start: 1, end: 1.6 });
    assert.deepEqual(read(["blow"], [1]), { start: 3, end: 3.4 });
  });

  test("an instant that was not reached counts nothing", (): void => {
    assert.deepEqual(read(["blow"], [0], [{ statement: { path: ["blow", "end"], passes: [0] }, second: null }]), { start: 1, end: 1.6 });
  });

  test("a single known end is both, and a group in which nothing happened has none", (): void => {
    assert.deepEqual(read(["late"], [], [{ statement: { path: ["late", "end"], passes: [] }, second: 4 }]), { start: 4, end: 4 });
    assert.equal(read(["blo"], []), null);
  });
});
