import type { IAutoMovieGarmentEdge } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ICutRun } from "./ICutRun";
import type { ICutSide } from "./ICutSide";
import { cutPairs } from "./cutPairs";

class CountingMap extends Map<number, { index: number }> {
  public keyVisits: number = 0;

  public override keys(): MapIterator<number> {
    const parent = super.keys();
    const self = this;
    return {
      [Symbol.iterator](): MapIterator<number> {
        return this;
      },
      next(): IteratorResult<number> {
        const res = parent.next();
        if (!res.done) ++self.keyVisits;
        return res;
      },
      return(): IteratorResult<number> {
        return { done: true, value: undefined };
      },
      throw(err?: unknown): IteratorResult<number> {
        throw err;
      },
      [Symbol.dispose](): void {},
    } as MapIterator<number>;
  }
}

describe("cutPairs", () => {
  test("matches 128 evenly spaced breaks with asymmetric gather, reversed span and bounded station key visits", () => {
    const dummyEdge = {} as IAutoMovieGarmentEdge;
    const makeRun = (length: number): { readonly run: ICutRun; readonly map: CountingMap } => {
      const map = new CountingMap();
      const run: ICutRun = {
        edge: dummyEdge,
        panel: "p",
        length,
        near: 1e-6,
        spacing: 0.05,
        darts: [],
        stations: map,
        notches: [],
        covered: [],
      };
      return { run, map };
    };

    const runA = makeRun(1.0);
    const runB = makeRun(2.0);
    const breakCount: number = 128;
    const breaksA: number[] = Array.from(
      { length: breakCount - 1 },
      (_, i) => ((i + 1) / breakCount) * 1.0,
    );
    const breaksB: number[] = Array.from(
      { length: breakCount - 1 },
      (_, i) => ((i + 1) / breakCount) * 2.0,
    );

    const sideA: ICutSide = {
      length: 1.0,
      spans: [{ run: runA.run, start: 0, end: 1.0, from: 0, to: 1 }],
      breaks: breaksA,
      marks: new Map([["mid", 0.5]]),
    };
    // Reversed second span (`from: 1, to: 0`) with 1:2 gather length.
    const sideB: ICutSide = {
      length: 2.0,
      spans: [{ run: runB.run, start: 0, end: 2.0, from: 1, to: 0 }],
      breaks: breaksB,
      marks: new Map([["mid", 1.0]]),
    };

    const stitch = cutPairs("seam", sideA, sideB, false);
    assert.equal(stitch.a.length, stitch.b.length);
    assert.ok(stitch.a.length >= breakCount + 1);
    assert.equal(stitch.notches.filter((n) => n === "mid").length, 1);
    assert.ok(
      runA.map.keyVisits <= 4 * stitch.a.length,
      `runA visited ${runA.map.keyVisits} keys for ${stitch.a.length} stations`,
    );
    assert.ok(
      runB.map.keyVisits <= 4 * stitch.b.length,
      `runB visited ${runB.map.keyVisits} keys for ${stitch.b.length} stations`,
    );

    // Unpaired notch throws cleanly.
    const badB: ICutSide = { ...sideB, marks: new Map() };
    assert.throws(() => cutPairs("bad", sideA, badB, false), /Unpaired notch mid/);
  });
});
