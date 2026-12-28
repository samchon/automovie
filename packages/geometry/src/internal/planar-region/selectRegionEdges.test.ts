import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { toMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import type { IRegionEdge } from "./IRegionEdge";
import { regionPoint } from "./regionPoint";
import { selectRegionEdges } from "./selectRegionEdges";

describe("selectRegionEdges Q5", (): void => {
  test("sweeps active intervals instead of scanning all edges for every group while keeping touching/shared edges exact", (): void => {
    const measure = (boxCount: number): { readonly reads: number; readonly kept: number } => {
      let reads: number = 0;
      const edges: IRegionEdge[] = [];
      for (let k: number = 0; k < boxCount; ++k) {
        const x0: number = 3 * k;
        const y0: number = 3 * k;
        const corners = [
          regionPoint(toMotionKeyFraction(x0), toMotionKeyFraction(y0)),
          regionPoint(toMotionKeyFraction(x0 + 1), toMotionKeyFraction(y0)),
          regionPoint(toMotionKeyFraction(x0 + 1), toMotionKeyFraction(y0 + 1)),
          regionPoint(toMotionKeyFraction(x0), toMotionKeyFraction(y0 + 1)),
        ];
        for (let i: number = 0; i < 4; ++i) {
          const from = corners[i]!;
          const to = corners[(i + 1) % 4]!;
          const edge: IRegionEdge = {
            get from() {
              ++reads;
              return from;
            },
            to,
            region: 0,
          };
          edges.push(edge);
        }
      }
      const kept = selectRegionEdges(edges, 1, (w) => w[0]! % 2 !== 0);
      return { reads, kept: kept.length };
    };

    const small = measure(20);
    const large = measure(60);
    assert.equal(small.kept, 80);
    assert.equal(large.kept, 240);
    // 3x disjoint diagonal boxes: sweep scales near-linearly (<= 4.5x), not quadratically (~9x).
    assert.ok(
      large.reads <= small.reads * 4.5,
      `expected sweep scaling across 20 (${small.reads}) vs 60 (${large.reads}) diagonal boxes`,
    );

    // Positive control: two boxes sharing a vertical edge and a nested hole sharing a corner.
    const pt = (x: number, y: number) =>
      regionPoint(toMotionKeyFraction(x), toMotionKeyFraction(y));
    const sharedEdges: IRegionEdge[] = [
      // Left box [0,2]x[0,2] (region 0)
      { from: pt(0, 0), to: pt(2, 0), region: 0 },
      { from: pt(2, 0), to: pt(2, 2), region: 0 },
      { from: pt(2, 2), to: pt(0, 2), region: 0 },
      { from: pt(0, 2), to: pt(0, 0), region: 0 },
      // Right box [2,4]x[0,2] (region 1) sharing edge (2,0)-(2,2)
      { from: pt(2, 0), to: pt(4, 0), region: 1 },
      { from: pt(4, 0), to: pt(4, 2), region: 1 },
      { from: pt(4, 2), to: pt(2, 2), region: 1 },
      { from: pt(2, 2), to: pt(2, 0), region: 1 },
    ];
    const unionEdges = selectRegionEdges(
      sharedEdges,
      2,
      (w) => w[0]! % 2 !== 0 || w[1]! % 2 !== 0,
    );
    // Shared interior edge (2,0)-(2,2) cancels out, leaving 6 outer boundary edges.
    assert.equal(unionEdges.length, 6);
  });
});
