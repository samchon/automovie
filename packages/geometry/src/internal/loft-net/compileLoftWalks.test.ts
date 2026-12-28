import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftSolid } from "../loft-solid/ILoftSolid";
import { prepareLoftSolid } from "../loft-solid/prepareLoftSolid";
import { compileLoftWalks } from "./compileLoftWalks";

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

test("compileLoftWalks skips unrelated subtrees per unique neighbour key while preserving difference cuts and radius ordinals", () => {
  let unrelatedChildReads: number = 0;
  const unrelatedLeaves: ILoftComposition[] = Array.from({ length: 32 }, (_, i) => leaf(`far${i}`));
  const unrelatedBranch: ILoftComposition = {
    type: "union",
    radius: 0.5,
    get children(): readonly ILoftComposition[] {
      ++unrelatedChildReads;
      return unrelatedLeaves;
    },
  };
  const tree: ILoftComposition = {
    type: "union",
    radius: 0.25,
    children: [
      {
        type: "difference",
        radius: 0.1,
        children: [leaf("base"), leaf("cutA"), leaf("cutB")],
      },
      unrelatedBranch,
      {
        type: "union",
        radius: 0.2,
        children: [leaf("arm0"), leaf("arm1"), leaf("arm2"), leaf("arm3")],
      },
    ],
  };

  // Six distinct neighbour keys referencing only occurrences 0,1,2 (diff) and 35..38 (arm0..arm3).
  // None references occurrences 3..34 inside unrelatedBranch.
  const keyLists: readonly (readonly number[])[] = [
    [0, 1],
    [1], // difference without first operand -> must produce cut: true
    [1, 2], // difference without first operand, two cutters
    [0, 35],
    [35, 36],
    [2, 37, 38],
  ];
  const starts = new Uint32Array(keyLists.length + 1);
  const flat: number[] = [];
  for (let i = 0; i < keyLists.length; ++i) {
    starts[i] = flat.length;
    flat.push(...keyLists[i]!);
  }
  starts[keyLists.length] = flat.length;

  const { program, programs } = compileLoftWalks(tree, starts, Int32Array.from(flat));
  assert.equal(program.length, keyLists.length);
  assert.equal(programs.length, keyLists.length);

  // Positive control: key [1] (missing first operand of difference at preorder blend ordinal 1) keeps cut: true.
  assert.deepEqual(programs[1], { type: "difference", radius: 1, cut: true, children: [0] });
  // Positive control: key [1, 2] keeps both cutters in order under difference ordinal 1 with cut: true.
  assert.deepEqual(programs[2], { type: "difference", radius: 1, cut: true, children: [0, 1] });
  // Positive control: key [2, 37, 38] preserves root union (ordinal 0), diff cut (ordinal 1), and arm union (ordinal 3).
  assert.deepEqual(programs[5], {
    type: "union",
    radius: 0,
    cut: false,
    children: [
      { type: "difference", radius: 1, cut: true, children: [0] },
      { type: "union", radius: 3, cut: false, children: [1, 2] },
    ],
  });

  // Work-count guard: indexing visits unrelatedBranch at most once total, never once per unique key.
  assert.ok(
    unrelatedChildReads <= 1,
    `expected <= 1 read of unrelatedBranch.children across ${keyLists.length} keys, got ${unrelatedChildReads}`,
  );
});
