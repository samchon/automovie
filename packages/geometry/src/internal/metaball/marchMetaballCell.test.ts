import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMetaballCorner } from "./IMetaballCorner";
import { marchMetaballCell } from "./marchMetaballCell";

describe("marchMetaballCell", (): void => {
  test("reads no level again and preserves ordered cuts across all cube masks", (): void => {
    for (let mask: number = 0; mask < 256; ++mask) {
      let reads: number = 0;
      const corners: IMetaballCorner[] = Array.from(
        { length: 8 },
        (_: unknown, id: number): IMetaballCorner => ({
          id, point: [id & 1, (id >> 1) & 1, id >> 2],
          get level(): number {
            ++reads;
            return mask & (1 << id) ? 1 : -1;
          },
        }),
      );
      const expected: number[][] = [];
      for (const i of [1, 2, 4])
        for (const j of [1, 2, 4]) {
          if (i === j) continue;
          const path: number[] = [0, i, i + j, 7];
          const ins: number[] = path.filter((k: number): boolean => !!(mask & (1 << k)));
          const outs: number[] = path.filter((k: number): boolean => !(mask & (1 << k)));
          if (!ins.length || !outs.length) continue;
          const u: number = ins[0]!;
          const v: number = outs[0]!;
          if (ins.length === 2) {
            const w: number = ins[1]!;
            const x: number = outs[1]!;
            expected.push(
              [8 * u + v, 8 * u + x, 8 * w + x, u, v],
              [8 * u + v, 8 * w + x, 8 * w + v, u, v],
            );
          } else {
            const one: number = ins.length === 1 ? u : v;
            expected.push([...(ins.length === 1 ? outs : ins).map(
              (other: number): number => 8 * one + other,
            ), u, v]);
          }
        }
      const actual: number[][] = [];
      assert.ok(marchMetaballCell(corners, mask,
        (a: IMetaballCorner, b: IMetaballCorner): number => 8 * a.id + b.id,
        (a: number, b: number, c: number, from: IMetaballCorner, to: IMetaballCorner): void => {
          actual.push([a, b, c, from.id, to.id]);
        },
      ));
      assert.equal(reads, 0);
      assert.deepEqual(actual, expected);
      if (expected.length) {
        let calls: number = 0;
        assert.equal(marchMetaballCell(corners, mask, (): null => {
          ++calls;
          return null;
        }, (): never => assert.fail("Incomplete face")), false);
        assert.equal(calls, 1);
      }
    }
  });
});
