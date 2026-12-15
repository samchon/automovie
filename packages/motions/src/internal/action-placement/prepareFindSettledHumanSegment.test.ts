import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareFindSettledHumanSegment } from "./prepareFindSettledHumanSegment";

describe("prepareFindSettledHumanSegment", () => {
  const a = { entryTime: 0 };
  const b = { entryTime: 2 };
  const c = { entryTime: 2 };
  const d = { entryTime: 1 };
  const e = { entryTime: 4 };

  test("finds the segment whose entry the time has reached, inclusive of the entry", () => {
    const find = prepareFindSettledHumanSegment([a, d, e]);
    assert.equal(find(0), a);
    assert.equal(find(1), d);
    assert.equal(find(3.9), d);
    assert.equal(find(4), e);
    assert.equal(find(9), e);
  });

  test("finds none before the first entry or among no segments", () => {
    assert.equal(prepareFindSettledHumanSegment([a, d, e])(-1), undefined);
    assert.equal(prepareFindSettledHumanSegment([])(1), undefined);
  });

  test("drops every segment a later-listed one enters before or with", () => {
    const find = prepareFindSettledHumanSegment([a, b, c, d, e]);
    assert.equal(find(2.5), d);
    assert.equal(find(0.5), a);
  });

  test("prefers the last placement at its boundary and shadows superseded entries", () => {
    const read = prepareFindSettledHumanSegment(SUPERSEDED);
    assert.deepEqual(
      [6, 0.999, 2, 1, 4, 5.999, 2].map((t) => read(t)?.name),
      ["last", undefined, "replacement", "first", "replacement", "replacement", "replacement"],
    );
  });

  test("ignores appends after its preparation", () => {
    const segments: ITimedSegment[] = [];
    const first: ITimedSegment = { name: "first", entryTime: 3 };
    segments.push(first);
    const settled = prepareFindSettledHumanSegment(segments);
    const next: ITimedSegment = { name: "next", entryTime: 7 };
    segments.push(next);
    assert.equal(settled(7), first);
    assert.equal(settled(2.999), undefined);
  });

  test("reuses the completed placement clock on repeated and reverse seeks", () => {
    let reads: number = 0;
    const segments: ITimedSegment[] = [0, 2, 1, 1, 4].map(
      (time: number, index: number): ITimedSegment => ({
        name: String(index),
        get entryTime(): number {
          ++reads;
          return time;
        },
      }),
    );
    const find: (t: number) => ITimedSegment | undefined =
      prepareFindSettledHumanSegment(segments);
    assert.equal(reads, segments.length);
    for (const [t, index] of [
      [4, 4], [1, 3], [2, 3], [1.25, 3], [0, 0], [-0, 0],
      [-1, -1], [1, 3], [4, 4], [1, 3],
    ] as const)
      assert.equal(find(t), index === -1 ? undefined : segments[index]);
    assert.equal(reads, segments.length);
  });

  test("bounds settled entry reads by a binary search after one preparation", () => {
    const length: number = 1_024;
    let keyReads: number = 0;
    const segments: ITimedSegment[] = Array.from({ length }, (_, index): ITimedSegment => ({
      name: String(index),
      get entryTime(): number {
        ++keyReads;
        return 2 * index;
      },
    }));
    const read = prepareFindSettledHumanSegment(segments);
    assert.ok(keyReads <= 2 * length);
    const limit: number = Math.ceil(Math.log2(length + 1));
    // Each lookup can halve the remaining range without scanning the segments again.
    for (const [t, index] of [[2_045, 1_022], [0, 0], [15, 7], [2_048, 1_023], [-1, -1], [15, 7]] as const) {
      const before: number = keyReads;
      assert.equal(read(t), index < 0 ? undefined : segments[index]);
      assert.ok(keyReads - before <= limit);
    }
  });
});

interface ITimedSegment {
  readonly name: string;
  readonly entryTime: number;
}

/** A later placement shares a boundary with, and supersedes, earlier ones. */
const SUPERSEDED: readonly ITimedSegment[] = [
  { name: "first", entryTime: 1 },
  { name: "later-second", entryTime: 4 },
  { name: "shared-boundary", entryTime: 2 },
  { name: "replacement", entryTime: 2 },
  { name: "last", entryTime: 6 },
];
