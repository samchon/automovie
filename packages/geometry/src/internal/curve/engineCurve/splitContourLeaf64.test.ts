import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { quarterArcSpan } from "../../test/engine/quarterArcSpan";
import { sampleSimplex } from "../../test/engine/sampleSimplex";
import { TURNED_FRAMES } from "../../test/engine/TURNED_FRAMES";
import { splitContourLeaf64 } from "./splitContourLeaf64";

describe("splitContourLeaf64", () => {
  const leaf = {
    net: [
      [0, 0, 0],
      [1, 0, 0],
      [2, 0, 0],
      [3, 0, 0],
    ] as [number, number, number][],
    start: 0,
    end: 2,
    depth: 0,
  };

  test("cuts at the interior phase and starts each side one level deeper", () => {
    const split = splitContourLeaf64(leaf, 0.5, 0.01);
    // Phase 0.5 of [0, 2] is t = 1/4 on a uniform line from 0 to 3.
    assert.deepEqual(split.point, [0.75, 0, 0]);
    assert.ok([...split.before, ...split.after].every((l) => l.depth >= 1));
  });

  test("joins the children end to end and keeps their chords within the tolerance of the arc", () => {
    for (const radius of [1e-3, 1e3])
      for (const { turn, back } of TURNED_FRAMES) {
        const net: AutoMovieVector3Tuple[] = quarterArcSpan(radius).map(turn);
        const at = (phase: number): AutoMovieVector3Tuple => {
          const t: number = phase / 2;
          const weights: number[] = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
          const sum = (axis: 0 | 1 | 2): number => weights.reduce((total, weight, i) => total + weight * net[i]![axis], 0);
          return [sum(0), sum(1), sum(2)];
        };
        const { point, before, after } = splitContourLeaf64({ ...leaf, net }, 0.5, 0.01 * radius);
        assert.ok(point.every((value, axis) => Math.abs(value - at(0.5)[axis]!) <= 1e-12 * radius));
        assert.equal(before.at(-1)!.end, 0.5);
        assert.equal(after[0]!.start, 0.5);
        const children = [...before, ...after];
        assert.equal(children[0]!.start, 0);
        assert.equal(children.at(-1)!.end, 2);
        for (const [i, child] of children.entries()) {
          if (i > 0) assert.equal(child.start, children[i - 1]!.end);
          for (const p of sampleSimplex([at(child.start), at(child.end)], 16)) {
            const [x, y, z] = back(p);
            // The cubic itself lies at most 2.73e-4 of the radius outside its circle.
            const miss: number = Math.hypot(Math.hypot(x, z) - radius, y);
            assert.ok(miss <= (0.01 + 2.73e-4 + 1e-12) * radius, `${miss} of ${radius}`);
          }
        }
      }
  });

  test("refuses a phase on or outside the leaf", () => {
    assert.throws(() => splitContourLeaf64(leaf, 0, 0.01), /strict interior generating phase/);
    assert.throws(() => splitContourLeaf64(leaf, 2, 0.01), /strict interior generating phase/);
  });
});
