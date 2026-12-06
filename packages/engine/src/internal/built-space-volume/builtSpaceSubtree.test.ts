import type { IAutoMovieBuiltSpace } from "@automovie/interface";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { builtSpaceSubtree } from "./builtSpaceSubtree";

function space(id: string, parent: string | null): IAutoMovieBuiltSpace {
  return { id, kind: "room", parent, cells: [] };
}

test("visits the root and its descendants breadth first in declaration order", () => {
  // house -> (hall, kitchen); hall -> closet; kitchen -> pantry.
  const spaces: IAutoMovieBuiltSpace[] = [
    space("closet", "hall"),
    space("hall", "house"),
    space("pantry", "kitchen"),
    space("kitchen", "house"),
    space("yard", null),
    space("house", null),
  ];
  assert.deepEqual(builtSpaceSubtree(spaces, "house"), [
    "house",
    "hall",
    "kitchen",
    "closet",
    "pantry",
  ]);
  assert.deepEqual(builtSpaceSubtree(spaces, "hall"), ["hall", "closet"]);
});

test("returns the root alone for a leaf or an undeclared id", () => {
  const spaces: IAutoMovieBuiltSpace[] = [space("hall", null)];
  assert.deepEqual(builtSpaceSubtree(spaces, "hall"), ["hall"]);
  assert.deepEqual(builtSpaceSubtree(spaces, "attic"), ["attic"]);
});

test("visits each id once through a parent cycle", () => {
  const spaces: IAutoMovieBuiltSpace[] = [space("a", "b"), space("b", "a")];
  assert.deepEqual(builtSpaceSubtree(spaces, "a"), ["a", "b"]);
});

test("visits a duplicated id once", () => {
  const spaces: IAutoMovieBuiltSpace[] = [space("nook", "hall"), space("nook", "hall")];
  assert.deepEqual(builtSpaceSubtree(spaces, "hall"), ["hall", "nook"]);
});
