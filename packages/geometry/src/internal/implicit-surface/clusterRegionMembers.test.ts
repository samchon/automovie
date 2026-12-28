import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRegionClusters } from "./IRegionClusters";
import { clusterRegionMembers } from "./clusterRegionMembers";

describe("clusterRegionMembers", (): void => {
  test("one split bounds work even when each sampled pivot removes just two members", () => {
    const reads = [512, 1024].map((n) => {
      const order = Array.from({ length: n }, (_, i) => i);
      const values = new Array<number>(n).fill(-1);
      for (let low = 0; low < n / 2; low += 2) {
        const mid = (low + n - 1) >> 1;
        values[order[low]!] = low;
        values[order[mid]!] = low + 1;
        [order[mid], order[low + 1]] = [order[low + 1]!, order[mid]!];
      }
      let next = n / 2;
      for (const index of order) if (values[index] === -1) values[index] = next++;
      const members = Int32Array.from(order, (_, i) => i);
      let worst = 0;
      for (const x of [values, [...members], [...members].reverse(), Array<number>(n).fill(0)]) {
        let probes = 0;
        const positions = new Proxy(x.flatMap((v) => [v, 0, 0]), {
          get(target, field, receiver) {
            ++probes;
            return Reflect.get(target, field, receiver);
          },
        });
        const { leafOf } = clusterRegionMembers(positions, members, n / 2);
        const sorted = [...members].sort((a, b) => x[a]! - x[b]! || a - b);
        for (const [rank, member] of sorted.entries())
          assert.equal(leafOf[member], rank < n / 2 ? 1 : 2);
        worst = Math.max(worst, probes);
      }
      return worst;
    });
    assert.ok(reads[0]! <= 64 * 512 && reads[1]! <= 64 * 1024, JSON.stringify(reads));
  });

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

  test("divides 65 level members within one list", (): void => {
    const whole: typeof Int32Array.prototype.slice = Int32Array.prototype.slice;
    let copied: number = 0;
    Int32Array.prototype.slice = function (this: Int32Array<ArrayBuffer>, ...range: [number?, number?]): Int32Array<ArrayBuffer> {
      const part: Int32Array<ArrayBuffer> = whole.apply(this, range);
      copied += part.length;
      return part;
    };
    try {
      const members: Int32Array = Int32Array.from({ length: 65 }, (_: unknown, i: number): number => i);
      const { leafOf, left }: IRegionClusters = clusterRegionMembers(new Float64Array(195), members, 32);
      assert.equal(copied, 0);
      assert.equal(left.length, 5);
      // Level members are halved by their order: 32, then 16 and 17 of the other 33.
      assert.deepEqual([...leafOf], [...members].map((i: number): number => (i < 32 ? 1 : i < 48 ? 3 : 4)));
      assert.deepEqual([...clusterRegionMembers(new Float64Array(96), members.subarray(0, 32), 32).left], [-1]);
      // A copied half is counted.
      members.slice(0, 32);
      assert.equal(copied, 32);
    } finally {
      Int32Array.prototype.slice = whole;
    }
  });
});
