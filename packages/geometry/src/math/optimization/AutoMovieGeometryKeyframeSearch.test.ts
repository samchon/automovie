import { AutoMovieGeometryKeyframeSearch } from "./AutoMovieGeometryKeyframeSearch";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

describe("key and segment search", () => {
  test("bounds probes on sorted clocks and overlapping priority intervals", () => {
    const halves = vi.spyOn(Math, "floor");
    try {
      for (const n of [128, 256]) {
        let reads = 0;
        const entries = Array.from({ length: n }, (_, i) => ({
          get start(): number { ++reads; return i; },
          get end(): number { ++reads; return i + 1; },
        }));
        const sorted = AutoMovieGeometryKeyframeSearch.prepareFirstContaining(entries);
        const priority = AutoMovieGeometryKeyframeSearch.prepareFirstContaining([...entries].reverse());
        for (const t of [0, n / 2 + 0.25, n - 1, n, -1]) {
          const expected = entries[Math.floor(t)];
          for (const probe of [sorted, priority]) {
            reads = 0;
            halves.mockClear();
            const actual = probe(t);
            const steps = halves.mock.calls.length;
            assert.equal(actual, expected);
            assert.ok(steps <= Math.ceil(Math.log2(n + 2)));
            assert.ok(reads <= (probe === priority ? 0 : steps + 1));
          }
        }
      }
    } finally {
      halves.mockRestore();
    }
  });

  test("uses the chosen exact-key segment and clamps ends on an irregular clock", () => {
    const keys = [0, 0.5, 2, 2.25, 10];
    const timeAt = (index: number): number => keys[index]!;
    const times = [6, -1, 2.25, 2.1, 2, 0.5, 11];
    assert.deepEqual(times.map(AutoMovieGeometryKeyframeSearch.prepareSegment(keys.length, timeAt, "previous")), [
      3, 0, 2, 2, 1, 0, 3,
    ]);
    assert.deepEqual(times.map(AutoMovieGeometryKeyframeSearch.prepareSegment(keys.length, timeAt, "next")), [
      3, 0, 3, 2, 2, 1, 3,
    ]);
    assert.equal(AutoMovieGeometryKeyframeSearch.prepareSegment(2, (index) => index * 5, "previous")(3), 0);
  });

  test("agrees with a linear scan at every midpoint and interior key of a long clock", () => {
    const keys = Array.from({ length: 200 }, (_, index) => index * 0.5);
    const segment = AutoMovieGeometryKeyframeSearch.prepareSegment(keys.length, (index) => keys[index]!, "previous");
    for (let index = 0; index + 1 < keys.length; ++index) {
      // The linear scan's segment for a midpoint is its own index.
      assert.equal(segment((keys[index]! + keys[index + 1]!) / 2), index);
      // An interior key ends the segment before it under "previous".
      if (index > 0) assert.equal(segment(keys[index]!), index - 1);
    }
  });
});

describe("interval ownership", () => {
  test("includes starts, excludes ends, and assigns a touching seam to the later interval", () => {
    const first = { start: 0, end: 1 };
    const second = { start: 1, end: 2 };
    const read = AutoMovieGeometryKeyframeSearch.prepareFirstContaining([first, second]);
    assert.equal(read(-1), undefined);
    assert.equal(read(0), first);
    assert.equal(read(1), second);
    assert.equal(read(2), undefined);
    assert.equal(AutoMovieGeometryKeyframeSearch.prepareFirstContaining([])(0), undefined);
    assert.equal(AutoMovieGeometryKeyframeSearch.prepareFirstContaining([first])(1), undefined);
  });

  test("uses list priority for overlaps and ignores inverted intervals", () => {
    const first = { start: 2, end: 4 };
    const second = { start: 4, end: 6 };
    const base = { start: 0, end: 10 };
    const read = AutoMovieGeometryKeyframeSearch.prepareFirstContaining([first, second, { start: 8, end: 7 }, base]);
    assert.equal(read(3), first);
    assert.equal(read(4), second);
    assert.equal(read(7.5), base);
    assert.equal(read(10), undefined);
    assert.equal(read(NaN), undefined);
    assert.equal(AutoMovieGeometryKeyframeSearch.prepareFirstContaining([first])(NaN), undefined);
  });

  test("prepareSegmentSweep and hinted prepareSegment agree across forward, reverse and random seeks", () => {
    // With a hint, stepping ahead by one key inspects at most the old
    // interval and the next boundary. The sweep also saves both endpoints.
    const count = 1025;
    for (const cached of [false, true]) {
      let reads = 0;
      const key = (i: number): number => { ++reads; return 2 * i; };
      const seek = cached
        ? AutoMovieGeometryKeyframeSearch.prepareSegmentSweep(count, key, "next")
        : AutoMovieGeometryKeyframeSearch.prepareSegment(count, key, "next");
      let previous = 0;
      for (let i = 0; i < count - 1; ++i) {
        previous = seek(2 * i + 0.25, previous);
        assert.equal(previous, i);
        const before = reads;
        assert.equal(seek(2 * i + 1, previous), i);
        if (cached) assert.equal(reads, before);
      }
      // One initial bisection and at most five reads per interval.
      assert.ok(reads <= 10 + 5 * (count - 1), `read ${reads} keys`);
    }
    const keys: readonly number[] = [-10, -2.5, 0, 1, 4.5, 100];
    const timeAt = (index: number): number => keys[index]!;
    const probes: readonly number[] = [-20, -10, -5, -2.5, 0, 0.5, 1, 3, 4.5, 50, 100, 150, 0, -15, 4.5];
    for (const tie of ["previous", "next"] as const) {
      const direct = AutoMovieGeometryKeyframeSearch.prepareSegment(keys.length, timeAt, tie);
      const sweep = AutoMovieGeometryKeyframeSearch.prepareSegmentSweep(keys.length, timeAt, tie);
      let hint: number | undefined;
      for (const t of probes) {
        const expected: number = direct(t);
        assert.equal(sweep(t), expected);
        const hinted: number = direct(t, hint);
        assert.equal(hinted, expected);
        hint = hinted;
      }
    }
  });
});
