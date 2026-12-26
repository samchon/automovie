import type { AutoMoviePhysicsClearanceProof } from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { sweepPairWindows } from "./sweepPairWindows";

interface IWork {
  n: number;
  layout: string;
  pairs: number;
  values: number;
  extra: number;
  kept: number;
}

test("window work includes the ordered scans, both cursors and every surviving pair", (): void => {
  const work: IWork[] = [];
  for (const n of [31, 63]) {
    const pairs: AutoMoviePhysicsClearanceProof.IPair[] = [];
    const runs: [number, number, number, number][] = [];
    let visits: number = 0;
    for (let a: number = 0; a < n; ++a) {
      for (let b: number = n; b < 2 * n; ++b)
        pairs.push({ type: "apart", a, get b(): number { ++visits; return b; }, gap: 0 });
      if (a > 0) runs.push([a, n + 1, a * n + 1, (a + 1) * n]);
    }
    for (const layout of ["sparse", "dense", "shuffled", "wide", "outlier"] as const) {
      for (const reverse of [false, true]) {
        let values: number = 0;
        let largest: number = 0;
        const centres = Array.from({ length: 2 * n }, (_, i) => {
          const j: number = i % n;
          const wide: boolean = layout === "wide" && i === 2 * n - 1;
          const outlier: boolean = layout === "outlier" && j === 1;
          const row: number = layout === "shuffled" ? (2 * j) % n : j;
          const x: number = wide ? 96 * n : (outlier ? 18_014_398_509_481_984 : 0) +
            (i < n ? 0 : outlier ? 4 : 1);
          const y: number = layout === "dense" ? (i < n ? 0 : 2 * j / (n - 1) - 1)
            : (layout === "outlier" ? 16384 : 64) * (reverse && i >= n ? n - 1 - row : row);
          const radius: number = wide ? 64 * n : outlier ? 2500 : 0.125;
          largest = Math.max(largest, radius);
          return {
            get x(): number { ++values; return x; },
            get y(): number { ++values; return y; },
            get z(): number { ++values; return 0; },
            get radius(): number { ++values; return radius; },
          };
        });
        const run = (ordered: boolean): readonly number[] | undefined =>
          sweepPairWindows(centres, pairs, runs, n + 1, 2 * n - 1, ordered, largest);
        values = 0;
        visits = 0;
        const full = run(false);
        assert.equal(visits, pairs.length);
        // Two centres and their radii are eight scalar reads per pair.
        assert.equal(values, 8 * pairs.length);
        values = 0;
        visits = 0;
        const selected = run(true);
        assert.deepEqual(selected, full);
        work.push({
          n, layout, pairs: visits, values, extra: values - 8 * visits, kept: selected?.length ?? pairs.length,
        });
      }
    }
  }
  for (const { n, layout, pairs, extra, values } of work) {
    if (layout === "dense") {
      // Only four extrema per axis are needed to rule out any saving.
      assert.equal(pairs, n * n);
      assert.ok(extra <= 3 * 4, JSON.stringify(work));
    } else if (layout === "shuffled") {
      // Abandon the axis by the end of the first monotonicity scan.
      assert.ok(extra <= 3 * 4 + n, JSON.stringify(work));
    } else {
      // Mandatory row and column, one diagonal, and at most one wide
      // column. Beyond the eight reads per visited pair, allow two
      // passes over both sets of balls, three monotonicity scans and
      // at most three reads per row and two per column per axis.
      assert.ok(pairs <= 4 * n, JSON.stringify(work));
      assert.ok(extra <= 16 * n + 3 * (2 * n + 5 * n + 4), JSON.stringify(work));
      assert.ok(values < 8 * n * n, JSON.stringify(work));
    }
  }
});
