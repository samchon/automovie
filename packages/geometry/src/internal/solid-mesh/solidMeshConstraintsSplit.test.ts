import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { solidMeshConstraintsSplit } from "./solidMeshConstraintsSplit";

describe("solidMeshConstraintsSplit", () => {
  const period: number = 8;

  test("keeps a vertical seam crossing inside a horizontal span", (): void => {
    const chart: Map<number, AutoMovieVector2Tuple> = new Map([
      [0, [0, 7]],
      [1, [0, 1]],
      [2, [-1, 0]],
      [3, [1, 0]],
    ]);
    const segments: Parameters<typeof solidMeshConstraintsSplit>[1] = [
      { a: 0, b: 1, turn: 1 },
      { a: 2, b: 3, turn: 0 },
    ];
    const missing = solidMeshConstraintsSplit(chart, segments, period);
    assert(!missing.success);
    assert.match(readGeometryFailureReason(missing), /subconstraints 0 and 1 cross/);

    chart.set(4, [0, 0]);
    const resolved = solidMeshConstraintsSplit(chart, segments, period);
    assert(resolved.success);
    assert.deepEqual(resolved.value, [
      { a: 0, b: 4, turn: 1, sources: [0] },
      { a: 1, b: 4, turn: 0, sources: [0] },
      { a: 2, b: 4, turn: 0, sources: [1] },
      { a: 3, b: 4, turn: 0, sources: [1] },
    ]);
  });

  test("splits a lifted crossing only when its shared vertex is supplied", (): void => {
    const chart: Map<number, AutoMovieVector2Tuple> = new Map([
      [0, [0, 7]],
      [1, [2, 1]],
      [2, [0, 0]],
      [3, [2, 0]],
    ]);
    const constraints: Parameters<typeof solidMeshConstraintsSplit>[1] = [
      { a: 0, b: 1, turn: 1 },
      { a: 2, b: 3, turn: 0 },
    ];

    const missing = solidMeshConstraintsSplit(chart, constraints, period);
    assert(!missing.success);
    assert.equal(readGeometryFailureReason(missing), "subconstraints 0 and 1 cross without a supplied shared vertex");

    const supplied: Map<number, AutoMovieVector2Tuple> = new Map(chart);
    supplied.set(4, [1, 0]);
    const split = solidMeshConstraintsSplit(supplied, constraints, period);
    assert(split.success, split.success ? undefined : readGeometryFailureReason(split));
    assert.deepEqual(split.value, [
      { a: 0, b: 4, turn: 1, sources: [0] },
      { a: 1, b: 4, turn: 0, sources: [0] },
      { a: 2, b: 4, turn: 0, sources: [1] },
      { a: 3, b: 4, turn: 0, sources: [1] },
    ]);
  });

  test("preserves lexicographically first crossing error under sweep-and-prune ordering", (): void => {
    // Subconstraint pair (0, 1) sits at higher x than pair (2, 3), so minX
    // sweep meets (2, 3) first but must still report (0, 1).
    const chart: Map<number, AutoMovieVector2Tuple> = new Map([
      [0, [10, 0]],
      [1, [12, 2]],
      [2, [10, 2]],
      [3, [12, 0]],
      [4, [0, 0]],
      [5, [2, 2]],
      [6, [0, 2]],
      [7, [2, 0]],
    ]);
    const constraints: Parameters<typeof solidMeshConstraintsSplit>[1] = [
      { a: 0, b: 1, turn: 0 },
      { a: 2, b: 3, turn: 0 },
      { a: 4, b: 5, turn: 0 },
      { a: 6, b: 7, turn: 0 },
    ];
    const refusal: ReturnType<typeof solidMeshConstraintsSplit> =
      solidMeshConstraintsSplit(chart, constraints, period);
    assert(!refusal.success);
    assert.equal(
      readGeometryFailureReason(refusal),
      "subconstraints 0 and 1 cross without a supplied shared vertex",
    );
  });

  test("scales subconstraint splitting linearly across unrelated distant segments", (): void => {
    function measureSplitGets(segmentCount: number): {
      readonly gets: number;
      readonly edgeCount: number;
    } {
      const backing: Map<number, AutoMovieVector2Tuple> = new Map();
      const constraints: { a: number; b: number; turn: number }[] = [];
      for (let i: number = 0; i < segmentCount; ++i) {
        const aId: number = i * 2;
        const bId: number = i * 2 + 1;
        const baseU: number = i * 3;
        backing.set(aId, [baseU, 0.25]);
        backing.set(bId, [baseU + 1, 1.25]);
        constraints.push({ a: aId, b: bId, turn: 0 });
      }
      let gets: number = 0;
      const counting: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>> = {
        get size(): number {
          return backing.size;
        },
        get(key: number): Readonly<AutoMovieVector2Tuple> | undefined {
          gets += 1;
          return backing.get(key);
        },
        has(key: number): boolean {
          return backing.has(key);
        },
        forEach(
          callbackfn: (
            value: Readonly<AutoMovieVector2Tuple>,
            key: number,
            map: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
          ) => void,
        ): void {
          backing.forEach(
            (value: AutoMovieVector2Tuple, key: number): void =>
              callbackfn(value, key, counting),
          );
        },
        entries(): MapIterator<[number, Readonly<AutoMovieVector2Tuple>]> {
          return backing.entries();
        },
        keys(): MapIterator<number> {
          return backing.keys();
        },
        values(): MapIterator<Readonly<AutoMovieVector2Tuple>> {
          return backing.values();
        },
        [Symbol.iterator](): MapIterator<
          [number, Readonly<AutoMovieVector2Tuple>]
        > {
          return backing[Symbol.iterator]();
        },
      };
      const result: ReturnType<typeof solidMeshConstraintsSplit> =
        solidMeshConstraintsSplit(counting, constraints, period);
      assert(
        result.success,
        result.success ? undefined : readGeometryFailureReason(result),
      );
      return { gets, edgeCount: result.value.length };
    }

    const small: { readonly gets: number; readonly edgeCount: number } =
      measureSplitGets(40);
    const large: { readonly gets: number; readonly edgeCount: number } =
      measureSplitGets(160);
    assert.equal(small.edgeCount, 40);
    assert.equal(large.edgeCount, 160);
    // Exact linear map lookups: 2 gets per segment + 2 gets per prepared edge.
    assert.equal(small.gets, 40 * 4);
    assert.equal(large.gets, 160 * 4);
    assert.ok(large.gets / small.gets <= 4.5);
  });
});
