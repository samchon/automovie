import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftSolid } from "../loft-solid/ILoftSolid";
import { prepareLoftSolid } from "../loft-solid/prepareLoftSolid";
import { tellLoftSides } from "./tellLoftSides";

const SOLID: ILoftSolid = prepareLoftSolid({
  detail: 1, start: [0, -1, 0], end: [0, 2, 0],
  rows: [0, 1].map((y) => [[1, y, 0], [0, y, 1], [-1, y, 0], [0, y, -1]] satisfies AutoMovieVector3Tuple[]),
});
const part = (name: string): ILoftComposition => ({ type: "part", name, solid: SOLID, frame: null, root: 0 });

test("what is taken from a body shows within it, and all other parts outside of each other", () => {
  const tree: ILoftComposition = {
    type: "union", radius: 0,
    children: [{ type: "difference", radius: 0, children: [part("body"), part("hollow"), part("other hollow")] }, part("limb")],
  };
  const [body, hollow, other, limb] = [0, 1, 2, 3];
  const sides = tellLoftSides(tree);
  for (const one of [hollow!, other!]) {
    assert.equal(sides[one]![body!], -1);
    assert.equal(sides[body!]![one], 1);
    assert.equal(sides[one]![limb!], 1);
    assert.equal(sides[limb!]![one], 1);
  }
  assert.equal(sides[hollow!]![other!], 1);
  assert.equal(sides[limb!]![body!], 1);
});
