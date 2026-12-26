import { nclose } from "@automovie/config";
import type { IAutoMovieMotionInterval } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IClipFrame } from "./IClipFrame";
import { findContactSpans } from "./findContactSpans";

interface IEdge {
  readonly spans: readonly IAutoMovieMotionInterval[];
  readonly reads: number;
  readonly unresolved: readonly [number, number][];
}

function edge(rising: boolean, time: number, recorded: boolean, jumps: boolean): IEdge {
  const frames: IClipFrame[] = [0, 1].map((at: number): IClipFrame => ({
    time: at, jumps: jumps && at === 0,
    places: new Float64Array(0), turns: new Float64Array(0),
    mirrors: new Float64Array(0), numbers: new Float64Array(0),
  }));
  function point(at: number): Float64Array {
    return Float64Array.of(0, rising ? at : 1 - at, 0);
  }
  const unresolved: [number, number][] = [];
  let reads: number = 0;
  const spans: readonly IAutoMovieMotionInterval[] = findContactSpans(
    { type: "found", distance: 0.5, speed: 3, gap: 0, least: 0 },
    frames, frames.map(({ time }: IClipFrame): Float64Array => point(time)), time,
    recorded ? (at: number): Float64Array => {
      // Even the finer clock needs at most 55 halvings around half a second.
      assert.ok(++reads <= 260, `the edge stopped advancing at ${at}`);
      return point(at);
    } : null,
    (before: number, after: number): number => unresolved.push([before, after]),
  );
  return { spans, reads, unresolved };
}

describe("Contact edges in a recorded clip", (): void => {
  for (const rising of [true, false]) {
    const direction: string = rising ? "leaves" : "arrives";
    test(`the point ${direction} at the same time on the recording and the fitted cubic`, (): void => {
      const time: number = 1 / 1024;
      // The unoptimized recording and sampled paths produced these binary intervals.
      const baseline: readonly IAutoMovieMotionInterval[] = rising
        ? [{ start: 0, end: 0.5 + time / 2 }]
        : [{ start: 0.5 - time / 2, end: 1 }];
      for (const recorded of [true, false]) {
        const { spans, reads, unresolved }: IEdge = edge(rising, time, recorded, false);
        assert.deepEqual(unresolved, []);
        assert.deepEqual(spans, baseline);
        assert.ok(nclose(rising ? spans[0]!.end : spans[0]!.start, 0.5, time));
        // Ten halvings read the point. Only the low end and the first midpoint
        // are close enough to need two neighbours for their speed.
        assert.ok(reads <= (recorded ? 10 + 2 * 2 : 0), `${reads} recording reads`);
        const jump: IEdge = edge(rising, time, recorded, true);
        assert.deepEqual(jump.unresolved, []);
        assert.deepEqual(jump.spans, []);
        assert.ok(jump.reads <= (recorded ? 2 : 0));
      }
    });

    test(`the point ${direction} even when no representable second splits the bracket`, (): void => {
      const { spans, unresolved }: IEdge = edge(rising, Number.EPSILON / 16, true, false);
      assert.equal(spans.length, 1);
      const { start, end }: IAutoMovieMotionInterval = spans[0]!;
      assert.equal(rising ? start : end, rising ? 0 : 1);
      assert.ok(Math.abs((rising ? end : start) - 0.5) <= Number.EPSILON);
      assert.equal(unresolved.length, 1);
      const [before, after]: [number, number] = unresolved[0]!;
      assert.ok(before < after && (before + after) / 2 === (rising ? end : start));
    });
  }
});
