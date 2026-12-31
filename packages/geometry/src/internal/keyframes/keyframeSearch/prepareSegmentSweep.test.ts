import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieGeometryKeyframeSearch } from "../../../math/optimization/AutoMovieGeometryKeyframeSearch";

test("a sweep reads no more keys until it crosses a cut", (): void => {
  const keys: number[] = [0, 1, 3];
  let reads: number = 0;
  const sweep: (t: number) => number = AutoMovieGeometryKeyframeSearch.prepareSegmentSweep(
    keys.length,
    (index: number): number => {
      ++reads;
      return keys[index]!;
    },
    "next",
  );
  assert.equal(sweep(0.5), 0);
  const first: number = reads;
  assert.equal(sweep(0.9), 0);
  assert.equal(reads, first);
  assert.equal(sweep(1), 1);
  const second: number = reads;
  assert.equal(sweep(2.9), 1);
  assert.equal(sweep(1), 1);
  assert.equal(sweep(4), 1);
  assert.equal(reads, second);
  assert.equal(sweep(0.9), 0);
});

for (const tie of ["next", "previous"] as const)
  test(`a ${tie} sweep preserves key ownership across jumps and reversals`, (): void => {
    const keys: number[] = Array.from({ length: 257 }, (_, i: number): number => i * i);
    let reads: number = 0;
    const sweep: (t: number) => number = AutoMovieGeometryKeyframeSearch.prepareSegmentSweep(
      keys.length,
      (index: number): number => {
        ++reads;
        return keys[index]!;
      },
      tie,
    );
    const times: number[] = keys.flatMap((key: number): number[] => [key - 0.5, key, key + 0.5]);
    const shuffled: number[] = times.map((_, i: number): number => times[(i * 127) % times.length]!);
    let previous: number | undefined;
    for (const t of [...times, ...times.slice().reverse(), ...shuffled]) {
      const upper: number = keys.findIndex((key: number): boolean =>
        tie === "next" ? key > t : key >= t,
      );
      const expected: number = upper < 0 ? keys.length - 2 : Math.max(0, upper - 1);
      reads = 0;
      assert.equal(sweep(t), expected);
      // Four nearby probes, eight bisections for 256 segments and two bounds.
      assert.ok(reads <= (previous === expected ? 0 : 14));
      previous = expected;
    }
  });
