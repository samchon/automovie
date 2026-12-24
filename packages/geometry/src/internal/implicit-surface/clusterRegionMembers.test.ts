import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRegionClusters } from "./IRegionClusters";
import { clusterRegionMembers } from "./clusterRegionMembers";

describe("clusterRegionMembers", (): void => {
  /** Any numbers, the same in every run, many of them equal. */
  const any = (i: number, of: number): number => (Math.imul(i + 1, 0x9e3779b1) >>> 0) % of;

  test.each([1, 7, 200, 1_000])("halves %s members by a whole sort of their longest side", (count: number): void => {
    for (const of of [1, 3, 5_000]) {
      const positions: number[] = Array.from({ length: 6 * count }, (_: unknown, i: number): number => any(i, of) / (1 + (i % 3)));
      const members: Int32Array = Int32Array.from({ length: count }, (_: unknown, i: number): number => 2 * i + 1);
      const { leafOf, left, right }: IRegionClusters = clusterRegionMembers(positions, members, 6);
      /** The leaf that a whole sort gives each place. */
      const expected: number[] = [];
      let nodes: number = 0;
      function split(places: number[]): number {
        const node: number = nodes++;
        if (places.length <= 6) {
          for (const place of places) expected[place] = node;
          assert.deepEqual([left[node], right[node]], [-1, -1]);
          return node;
        }
        const at = (place: number, k: number): number => positions[3 * members[place]! + k]!;
        const sides: number[] = [0, 1, 2].map((k: number): number => {
          const values: number[] = places.map((place: number): number => at(place, k));
          return Math.max(...values) - Math.min(...values);
        });
        const axis: number = sides.indexOf(Math.max(...sides));
        const sorted: number[] = [...places].sort((a: number, b: number): number => at(a, axis) - at(b, axis) || a - b);
        const half: number = places.length >> 1;
        assert.deepEqual([split(sorted.slice(0, half)), split(sorted.slice(half))], [left[node], right[node]]);
        return node;
      }
      split(members.reduce((all: number[], _: number, i: number): number[] => [...all, i], []));
      assert.equal(left.length, nodes);
      assert.deepEqual([...leafOf], expected);
    }
  });
});
