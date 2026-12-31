import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftSolid } from "../loft-solid/ILoftSolid";
import { prepareLoftSolid } from "../loft-solid/prepareLoftSolid";
import { measureLoftJoins } from "./measureLoftJoins";
import { prepareLoftTreeIndex } from "./prepareLoftTreeIndex";
import { tellLoftSides } from "./tellLoftSides";

const SOLID: ILoftSolid = prepareLoftSolid({
  detail: 1,
  start: [0, -1, 0],
  end: [0, 2, 0],
  rows: [0, 1].map((y) => [
    [1, y, 0],
    [0, y, 1],
    [-1, y, 0],
    [0, y, -1],
  ] satisfies AutoMovieVector3Tuple[]),
});

const leaf = (name: string): ILoftComposition.IPart => ({
  type: "part",
  name,
  solid: SOLID,
  frame: null,
  root: 0,
});

test("prepareLoftTreeIndex bounds preparation and ordered pair reads on skewed and balanced cuts", () => {
  const part = leaf("same");
  assert.deepEqual(prepareLoftTreeIndex(part).parts, [part]);
  const costs = [256, 512].map((n) => {
    const out: number[] = [];
    for (const shape of ["skewed", "balanced", "flat"]) {
      const build = (start: number, end: number): ILoftComposition => {
        if (end - start === 1) return part;
        const split = shape === "skewed" ? end - 1 : (start + end) / 2;
        return {
          type: "difference",
          radius: end - start,
          children: shape === "flat" ? Array<ILoftComposition>(n).fill(part)
            : [build(start, split), build(split, end)],
        };
      };
      const tree = build(0, n);
      const from = Int32Array.from;
      let entries = 0;
      let reads = 0;
      try {
        Int32Array.from = new Proxy(from, {
          apply(target, receiver, args) {
            const table: Int32Array = Reflect.apply(target, receiver, args);
            entries += table.length;
            return new Proxy(table, {
              get(row, key) {
                ++reads;
                return Reflect.get(row, key);
              },
            });
          },
        });
        const index = prepareLoftTreeIndex(tree);
        assert.ok(entries <= 8 * n);
        assert.equal(index.parts.length, n);
        for (let i = 1; i < n; ++i) {
          const width = shape === "skewed" ? i + 1
            : shape === "balanced" ? 2 ** (1 + Math.floor(Math.log2(i))) : n;
          assert.equal(index.joinWidth(0, i), width);
          assert.equal(index.joinWidth(i, 0), width);
          assert.equal(index.side(0, i), 1);
          assert.equal(index.side(i, 0), -1);
        }
        out.push(entries + reads);
      } finally {
        Int32Array.from = from;
      }
    }
    return out;
  });
  for (const [i, n] of [256, 512].entries()) {
    const [skewed, balanced, flat] = costs[i]!;
    const limit = n * (16 + 24 * Math.log2(n));
    assert.ok(skewed! <= limit && balanced! <= limit && flat! <= 24 * n, JSON.stringify(costs));
  }
});

test("the join width of a pair is read where its side was found, without another climb", () => {
  const n: number = 64;
  const build = (end: number): ILoftComposition => end === 1
    ? leaf("low")
    : { type: "difference", radius: end, children: [build(end - 1), leaf("high")] };
  const from = Int32Array.from;
  /** Reads of each table, in the order in which the tables are made. */
  const reads: number[] = [];
  try {
    Int32Array.from = new Proxy(from, {
      apply(target, receiver, args) {
        const made: number = reads.push(0) - 1;
        return new Proxy(Reflect.apply(target, receiver, args) as Int32Array, {
          get(row, key) {
            ++reads[made]!;
            return Reflect.get(row, key);
          },
        });
      },
    });
    const index = prepareLoftTreeIndex(build(n));
    for (let i = 1; i < n; ++i) assert.equal(index.side(i, 0), -1);
    // The third and fourth tables are the ends of the subtrees and the jumps over their parents.
    const climbed: number[] = [reads[2]!, reads[3]!];
    assert.ok(climbed[0]! > 0);
    for (let i = 1; i < n; ++i) assert.equal(index.joinWidth(0, i), i + 1);
    assert.deepEqual([reads[2], reads[3]], climbed);
  } finally {
    Int32Array.from = from;
  }
});

test("prepareLoftTreeIndex matches tellLoftSides and measureLoftJoins across nested unions, differences, and repeated solids", () => {
  const tree: ILoftComposition = {
    type: "union",
    radius: 0.75,
    children: [
      {
        type: "difference",
        radius: 0.25,
        children: [
          {
            type: "union",
            radius: 0.1,
            children: [leaf("bodyA"), leaf("bodyB")],
          },
          leaf("cut1"),
          {
            type: "difference",
            radius: 0.05,
            children: [leaf("cut2Base"), leaf("cut2Inner")],
          },
        ],
      },
      leaf("limb1"),
      leaf("limb2"),
    ],
  };

  const index = prepareLoftTreeIndex(tree);
  const sides = tellLoftSides(tree);
  const widths = measureLoftJoins(tree);

  // Body pair meets at 0.1, inner cut pair at 0.05. Other pairs in
  // the difference meet at 0.25, and either limb at the outer 0.75.
  for (let i = 0; i < 7; ++i)
    for (let j = i + 1; j < 7; ++j) {
      const expected = j >= 5 ? 0.75 : j === 1 ? 0.1 : i === 3 ? 0.05 : 0.25;
      assert.equal(widths[i]![j], expected);
      assert.equal(widths[j]![i], expected);
    }
  assert.equal(index.parts.length, 7);
  assert.deepEqual(index.radii, [0.75, 0.25, 0.1, 0.05]);
  for (let i = 0; i < index.parts.length; ++i) {
    for (let j = 0; j < index.parts.length; ++j) {
      if (i === j) continue;
      assert.equal(
        index.side(i, j),
        sides[i]![j],
        `side(${i}, ${j}) mismatch`,
      );
      assert.equal(
        index.joinWidth(i, j),
        widths[i]![j],
        `joinWidth(${i}, ${j}) mismatch`,
      );
    }
  }
});
