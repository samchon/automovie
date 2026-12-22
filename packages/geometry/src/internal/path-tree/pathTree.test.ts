import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPathTree } from "./IPathTree";
import { pathNode } from "./pathNode";
import { pathValue } from "./pathValue";
import { pathValues } from "./pathValues";

test("a path is found by its steps, not by how they read when joined", (): void => {
  const tree: IPathTree<string, number> = { next: new Map() };
  for (const [index, path] of [[], ["a"], ["a", "b"], ["a/b"], ["b", "a"], ['a","b']].entries())
    pathNode(tree, path).value = index;
  assert.deepEqual([[], ["a"], ["a", "b"], ["a/b"], ["b", "a"], ['a","b']].map((path) => pathValue(tree, path)), [0, 1, 2, 3, 4, 5]);
  assert.equal(pathNode(tree, ["a", "b"]), pathNode(tree, ["a", "b"]));
  pathNode(tree, ["c", "empty"]);
  assert.deepEqual([...pathValues(tree)], [0, 1, 2, 3, 4, 5]);
});

test("reading a missing path leaves the tree as it was", (): void => {
  const tree: IPathTree<number, string> = { next: new Map() };
  pathNode(tree, [1, 2]).value = "end";
  assert.equal(pathValue(tree, [1]), undefined);
  assert.equal(pathValue(tree, [1, 2, 3]), undefined);
  assert.equal(pathValue(tree, [1, 2]), "end");
  assert.equal(pathNode(tree, [1, 2]).next.size, 0);
});
