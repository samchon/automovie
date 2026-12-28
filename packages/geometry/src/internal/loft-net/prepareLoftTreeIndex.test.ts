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
