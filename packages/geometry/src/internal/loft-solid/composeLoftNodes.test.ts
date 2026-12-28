import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftNode } from "./ILoftNode";
import { LOFT_ROOM } from "./LOFT_ROOM";
import { composeLoftNodes } from "./composeLoftNodes";
import { measureLoftRoom } from "./measureLoftRoom";

const ring = (y: number): AutoMovieVector3Tuple[] => [[1, y, 0], [0, y, 1], [-1, y, 0], [0, y, -1]];
const part = (detail: number): ILoftNode.IPart => ({
  type: "part", name: `${detail}`, sketch: { detail, rows: [ring(0), ring(1)], start: [0, -1, 0], end: [0, 2, 0] },
});
const blends = (tree: ILoftComposition): ILoftComposition.IBlend[] =>
  tree.type === "part" ? [] : [tree, ...tree.children.flatMap(blends)];

test("a blend holds the room that its later children ask for, whatever the first one is", () => {
  const cut: ILoftNode = { type: "difference", radius: 0, children: [part(4), part(1), part(2)] };
  const [outer, inner] = blends(composeLoftNodes({ type: "union", radius: 1, children: [cut, part(3)] }, null));
  assert.equal(inner!.room, 2 * LOFT_ROOM * 2);
  assert.equal(outer!.room, 2 * LOFT_ROOM * 3);
  // One level up, the coarsest first child of the cut counts as well.
  const [turned] = blends(composeLoftNodes({ type: "union", radius: 1, children: [part(3), cut] }, null));
  assert.equal(turned!.room, 2 * LOFT_ROOM * 4);
});

test("a tree of any depth is walked once, and every blend holds what a walk of its own would find", () => {
  for (const depth of [2, 4, 8]) {
    let walks: number = 0;
    let node: ILoftNode = part(1);
    for (let level: number = 0; level < depth; ++level) {
      const children: readonly ILoftNode[] = [part(1 + level % 3), node];
      node = { type: "union", radius: 0, get children() { ++walks; return children; } };
    }
    const composed: readonly ILoftComposition.IBlend[] = blends(composeLoftNodes(node, null));
    assert.equal(walks, depth);
    assert.equal(composed.length, depth);
    // Control: the walks that find each room anew open every blend once for each one above it.
    let opened: number = 0;
    const bare = (tree: ILoftComposition): ILoftComposition => {
      if (tree.type === "part") return tree;
      const children: readonly ILoftComposition[] = tree.children.map(bare);
      return { type: tree.type, radius: tree.radius, get children() { ++opened; return children; } };
    };
    const [stripped, held] = [composed.map(bare) as ILoftComposition.IBlend[], composed.map(({ room }) => room)];
    assert.deepEqual(stripped.map(measureLoftRoom), held);
    assert.ok(opened >= depth * (depth + 1) / 2, `${opened} at ${depth}`);
  }
});
