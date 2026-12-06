import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareFindEnteredHumanSegment } from "./prepareFindEnteredHumanSegment";
import { prepareFindSettledHumanSegment } from "./prepareFindSettledHumanSegment";

test("prefers the last placement at its boundary and shadows superseded entries", () => {
  const segments: ITimedSegment[] = [
    { name: "first", entryTime: 1 },
    { name: "later-second", entryTime: 4 },
    { name: "shared-boundary", entryTime: 2 },
    { name: "replacement", entryTime: 2 },
    { name: "last", entryTime: 6 },
  ];
  for (const prepare of [prepareFindEnteredHumanSegment, prepareFindSettledHumanSegment]) {
    const read = prepare(segments);
    assert.deepEqual(
      [6, 0.999, 2, 1, 4, 5.999, 2].map((t) => read(t)?.name),
      ["last", undefined, "replacement", "first", "replacement", "replacement", "replacement"],
    );
  }
});

test("observes subsequent appends only while placement is live", () => {
  const segments: ITimedSegment[] = [];
  const live = prepareFindEnteredHumanSegment(segments);
  assert.equal(live(8), undefined);
  const first: ITimedSegment = { name: "first", entryTime: 3 };
  segments.push(first);
  const settled = prepareFindSettledHumanSegment(segments);
  const next: ITimedSegment = { name: "next", entryTime: 7 };
  segments.push(next);
  assert.equal(live(7), next);
  assert.equal(settled(7), first);
  assert.equal(live(6.999), first);
  assert.equal(settled(2.999), undefined);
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

interface ITimedSegment {
  readonly name: string;
  readonly entryTime: number;
}
