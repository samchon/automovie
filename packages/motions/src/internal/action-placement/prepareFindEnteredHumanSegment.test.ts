import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareFindEnteredHumanSegment } from "./prepareFindEnteredHumanSegment";

describe("prepareFindEnteredHumanSegment", () => {
  const a = { entryTime: 0 };
  const b = { entryTime: 1 };
  const c = { entryTime: 3 };

  test("finds the last segment entered by the time, inclusive of its entry", () => {
    const find = prepareFindEnteredHumanSegment([a, b, c]);
    assert.equal(find(0), a);
    assert.equal(find(2), b);
    assert.equal(find(3), c);
    assert.equal(find(10), c);
  });

  test("finds none before the first entry or among no segments", () => {
    assert.equal(prepareFindEnteredHumanSegment([a, b, c])(-0.1), undefined);
    assert.equal(prepareFindEnteredHumanSegment([])(5), undefined);
  });

  test("prefers the later-listed segment over an earlier one that entered later", () => {
    const late = { entryTime: 5 };
    const back = { entryTime: 2 };
    assert.equal(prepareFindEnteredHumanSegment([a, late, back])(6), back);
  });

  test("prefers the last placement at its boundary and shadows superseded entries", () => {
    const read = prepareFindEnteredHumanSegment(SUPERSEDED);
    assert.deepEqual(
      [6, 0.999, 2, 1, 4, 5.999, 2].map((t) => read(t)?.name),
      ["last", undefined, "replacement", "first", "replacement", "replacement", "replacement"],
    );
  });

  test("observes subsequent appends while placement is live", () => {
    const segments: ITimedSegment[] = [];
    const live = prepareFindEnteredHumanSegment(segments);
    assert.equal(live(8), undefined);
    const first: ITimedSegment = { name: "first", entryTime: 3 };
    segments.push(first);
    const next: ITimedSegment = { name: "next", entryTime: 7 };
    segments.push(next);
    assert.equal(live(7), next);
    assert.equal(live(6.999), first);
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
