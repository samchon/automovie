import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionMeeting,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HumanMeetingIndex } from "./HumanMeetingIndex";

type IMeetingRecord = IAutoMovieMotionHumanPerformanceState.IMeetingRecord;

describe("HumanMeetingIndex", () => {
  test("rollback restores an anchored partner's departure and removes abandoned trials", () => {
    const index = new HumanMeetingIndex();
    function place(anchor: string, start: number): void {
      const placed: IMeetingRecord = record(KEYS[0]!, "ann");
      placed.meeting.starts = { ann: 1, bob: start };
      index.push({ ...placed, anchor });
    }
    place("first", 0);
    place("first", 1);
    place("other", 2);
    assert.equal(index.departure("first", "bob"), 1);
    assert.equal(index.departure("other", "bob"), 2);
    assert.equal(index.departure("first", "ann"), undefined);
    assert.equal(index.departure("first", "cid"), undefined);
    index.truncate(1);
    assert.equal(index.departure("first", "bob"), 0);
    assert.equal(index.departure("other", "bob"), undefined);
    index.truncate(0);
    assert.equal(index.departure("first", "bob"), undefined);
  });

  test("reads the latest record of an act, cast and window without visiting another record", () => {
    const index = new HumanMeetingIndex();
    const reads = { fields: 0 };
    const keys: readonly IKey[] = KEYS;
    for (let round = 0; round < 3; ++round)
      for (const key of keys) index.push(record(key, `${round}`, reads));
    const keyed: number = reads.fields;

    for (const key of [...keys, ...[...keys].reverse(), keys[2]!, keys[0]!])
      assert.equal(index.last(...key)?.subject, "2", key[0]);
    assert.equal(index.last("handshake", ["ann", "cid"], undefined), undefined);
    assert.equal(index.last("handshake", ["ann", "bob"], { start: 0, end: 2 }), undefined);
    assert.equal(reads.fields, keyed);
  });

  test("a reversed scan of the records visits every later record, so it fails the lookup bound", () => {
    // The controlled reproduction of the earlier reader.
    const records: IMeetingRecord[] = [];
    const reads = { fields: 0 };
    for (let round = 0; round < 3; ++round)
      for (const key of KEYS) records.push(record(key, `${round}`, reads));
    reads.fields = 0;
    const [act, cast, window] = KEYS[0]!;
    const kept = [...records].reverse().find(
      (r) =>
        r.act === act &&
        r.cast.length === cast.length &&
        r.cast.every((s, i) => s === cast[i]) &&
        r.window?.start === window?.start &&
        r.window?.end === window?.end,
    );
    assert.equal(kept?.subject, "2");
    assert.ok(reads.fields > 0);
  });

  test("a truncate drops a rolled-back placement's records, and a read returns the earlier record without a field read", () => {
    const index = new HumanMeetingIndex();
    const reads = { fields: 0 };
    const [act, cast, window] = KEYS[0]!;
    const first: IMeetingRecord = record(KEYS[0]!, "first", reads);
    index.push(first);
    const kept: number = index.records.length;
    index.push(record(KEYS[0]!, "trial", reads));
    index.push(record(KEYS[1]!, "trial", reads));
    const keyed: number = reads.fields;
    index.truncate(kept);
    assert.deepEqual(index.records, [first]);
    assert.equal(index.last(act, cast, window), first);
    assert.equal(index.last(...KEYS[1]!), undefined);
    assert.equal(reads.fields, keyed);
    const replaced: IMeetingRecord = record(KEYS[1]!, "placed");
    index.push(replaced);
    assert.equal(index.last(...KEYS[1]!), replaced);
    assert.equal(index.last(act, cast, window), first);
  });

  test("answers as the reversed scan over any sequence of pushes, truncates and reads", () => {
    const index = new HumanMeetingIndex();
    const records: readonly IMeetingRecord[] = index.records;
    let seed: number = 7;
    const next = (n: number): number => ((seed = (seed * 16807) % 2147483647) % n);
    for (let step = 0; step < 400; ++step) {
      const key: IKey = KEYS[next(KEYS.length)]!;
      const op: number = next(5);
      if (op < 2) index.push(record(key, `${step}`));
      else if (op === 2) index.truncate(next(records.length + 1));
      else {
        const [act, cast, window] = key;
        const scanned = [...records].reverse().find(
          (r) =>
            r.act === act &&
            r.cast.length === cast.length &&
            r.cast.every((s, i) => s === cast[i]) &&
            r.window?.start === window?.start &&
            r.window?.end === window?.end,
        );
        assert.equal(index.last(act, cast, window), scanned, `step ${step}`);
      }
    }
  });
});

type IKey = [string, readonly string[], IAutoMovieMotionMeeting.IWindow | undefined];

const KEYS: readonly IKey[] = [
  ["handshake", ["ann", "bob"], undefined],
  ["handshake", ["ann", "bob"], { start: 1, end: 2 }],
  ["handshake", ["ann", "bob"], { start: 1, end: 3 }],
  ["handshake", ["ann", "bob", "cid"], undefined],
  ["handover", ["ann", "bob"], undefined],
  ["handshake", ["bob", "cid"], undefined],
];

/** A record of a meeting computed by `subject`, its fields counting reads. */
function record(
  [act, cast, window]: IKey,
  subject: string,
  reads: { fields: number } = { fields: 0 },
): IMeetingRecord {
  return {
    get act(): string {
      ++reads.fields;
      return act;
    },
    get cast(): readonly string[] {
      ++reads.fields;
      return cast;
    },
    get window(): IAutoMovieMotionMeeting.IWindow | undefined {
      ++reads.fields;
      return window;
    },
    subject,
    meeting: {} as IAutoMovieMotionMeeting,
  };
}
