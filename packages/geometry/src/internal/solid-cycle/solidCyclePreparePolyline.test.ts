import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareSolidCycleChart } from "./prepareSolidCycleChart";
import { solidCyclePreparePolyline } from "./solidCyclePreparePolyline";
import { solidCycleWindingCrossings } from "./solidCycleWindingCrossings";

test("a winding phase shares its crossing but tests each station independently", (): void => {
  let reads: number = 0;
  const chart: [number, number][] = [[2, 0], [4, 2], [2, 4]];
  Object.defineProperty(chart[0]!, 1, {
    get(): number { ++reads; return 0; },
  });
  for (const kind of ["start", "end"] as const) {
    const side: (u: number, v: number) => boolean =
      solidCyclePreparePolyline({ kind, chart }, 6);
    assert.equal(side(3, 1), true);
    reads = 0;
    assert.equal(side(2, 1), kind === "end");
    assert.equal(side(4, 1), kind === "start");
    assert.equal(reads, 0);
    assert.equal(side(2, 0), true);
  }
});

test("phase bins retain ordered seam crossings without scanning the cycle", (): void => {
  const chart: [number, number][] = Array.from({ length: 64 },
    (_, i: number): [number, number] => [i % 5, i]);
  const cycle = { kind: "start", chart } as const;
  const prepared: ReturnType<typeof prepareSolidCycleChart> = prepareSolidCycleChart(cycle, 64);
  const probe = (v: number): void => {
    const bins = prepared.candidates;
    assert.ok(bins);
    // Each bin spans two intervals plus at most one neighbour on each side.
    if (Math.abs(v) <= 64) {
      const i: number = bins.bucket(v);
      assert.ok(bins.starts[i + 1]! - bins.starts[i]! <= 4);
    }
    assert.deepEqual([...solidCycleWindingCrossings(cycle, v, 64, prepared)],
      [...solidCycleWindingCrossings(cycle, v, 64)]);
  };
  for (const phase of [-128, -64, -Number.MIN_VALUE, -0, Number.MIN_VALUE, 64, 128]) probe(phase);
  for (let i: number = 63; i > 0; --i)
    for (const v of [i - Number.EPSILON * i, i, i + Number.EPSILON * i]) probe(v);
});

test("a repeatedly folded winding cycle retains every crossing in chart order", (): void => {
  const chart: [number, number][] = Array.from({ length: 64 },
    (_, i: number): [number, number] => [i, i % 2 ? 31 : 0]);
  const cycle = { kind: "end", chart } as const;
  const prepared: ReturnType<typeof prepareSolidCycleChart> = prepareSolidCycleChart(cycle, 64);
  assert.equal(prepared.candidates, undefined);
  const indices: number[] = [...solidCycleWindingCrossings(cycle, 16, 64, prepared)].map((hit) => hit.index);
  assert.deepEqual(indices, chart.map((_, i: number) => i));
});
