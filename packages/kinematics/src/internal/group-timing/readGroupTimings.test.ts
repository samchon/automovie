import type { IAutoMovieMotionInterval, IAutoMovieStagedEvent, IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readGroupTimings } from "./readGroupTimings";

const event = (kind: IAutoMovieStagedEvent["kind"], second: number, path: readonly string[], passes: readonly number[]): IAutoMovieStagedEvent => ({
  kind, second, statement: { path, passes }, bodies: new Int32Array(), relation: -1, normal: null, point: null, impulse: null, speed: null,
});

describe("When groups of statements last", (): void => {
  const events: readonly IAutoMovieStagedEvent[] = [
    event("begin", 1, ["blow", "push"], [0]), event("impact", 1.4, ["blow", "hit"], [0]), event("end", 1.6, ["blow", "lean"], [0]),
    event("begin", 3, ["blow", "push"], [1]), event("impact", 3.4, ["blow", "hit"], [1]),
  ];
  const instants: IAutoMovieStagedMotion["instants"] = [
    { statement: { path: ["blow", "begin"], passes: [0] }, second: 0.5 }, { statement: { path: ["blow", "end"], passes: [0] }, second: 2 },
    { statement: { path: ["blow", "deep", "end"], passes: [1] }, second: 8 },
  ];
  const read = (path: readonly string[], passes: readonly number[], named: IAutoMovieStagedMotion["instants"] = instants): IAutoMovieMotionInterval | null =>
    readGroupTimings({ events, instants: named }, [{ path, passes }])[0]!;

  test("its own instants count before everything below it", (): void => {
    assert.deepEqual(read(["blow"], [0]), { start: 0.5, end: 2 });
  });

  test("without them it lasts from the first to the last event", (): void => {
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

  test("a group around a cycle holds all its passes, and each group keeps its place in the answer", (): void => {
    const inner = [event("begin", 1, ["all", "turn", "step"], [0]), event("end", 2, ["all", "turn", "step"], [0]), event("end", 4, ["all", "turn", "step"], [1])];
    assert.deepEqual(
      readGroupTimings({ events: inner, instants: [] }, [
        { path: ["all"], passes: [] }, { path: ["none"], passes: [] }, { path: ["all", "turn"], passes: [] },
      ]),
      [{ start: 1, end: 4 }, null, { start: 1, end: 4 }],
    );
  });

  test("GT: trie lookup reads each event path segment at most once without JSON serialization", (): void => {
    const depth: number = 6;
    const prefix: readonly string[] = ["g0", "g1", "g2", "g3", "g4"];
    const groups = Array.from({ length: depth - 1 }, (_, i) => ({
      path: prefix.slice(0, i + 1),
      passes: [0, 1].slice(0, Math.min(i, 2)),
    }));
    let segmentReads: number = 0;
    const countedPath = new Proxy([...prefix, "leaf"], {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++segmentReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const ev: IAutoMovieStagedEvent = {
      kind: "begin", second: 2, statement: { path: countedPath, passes: [0, 1] },
      bodies: new Int32Array(), relation: -1, normal: null, point: null, impulse: null, speed: null,
    };
    const result = readGroupTimings({ events: [ev], instants: [] }, groups);
    assert.equal(result.length, groups.length);
    for (const one of result) assert.deepEqual(one, { start: 2, end: 2 });
    // One read per prefix segment (5 reads), instead of O(depth^2 * passes) via path.slice + JSON.stringify.
    assert.ok(segmentReads <= depth, `expected <= ${depth} segment reads, got ${segmentReads}`);
  });
});
