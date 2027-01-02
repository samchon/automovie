import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftNode } from "./ILoftNode";
import { LOFT_ROOM } from "./LOFT_ROOM";
import { composeLoftNodes } from "./composeLoftNodes";
import { measureLoftRoom } from "./measureLoftRoom";
import { readLoftComposition } from "./readLoftComposition";
import { readLoftSolid } from "./readLoftSolid";
import { windLoftSolid } from "./windLoftSolid";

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

test("composed parts attach an exterior winding anchor so distance reads skip solid-angle sums", () => {
  const composed = composeLoftNodes(part(0.5), null);
  assert.equal(composed.type, "part");
  assert.ok(composed.middle !== undefined && composed.middle.turns === 0);
  let dipoleReads: number = 0;
  const rawDipoles: Float64Array = composed.solid.dipoles;
  const tracked = { ...composed.solid };
  Object.defineProperty(tracked, "dipoles", {
    get(): Float64Array {
      ++dipoleReads;
      return rawDipoles;
    },
    enumerable: true,
    configurable: true,
  });
  const seeded: ILoftComposition.IPart = { ...composed, solid: tracked };
  const unseeded: ILoftComposition.IPart = { ...composed, solid: tracked, middle: undefined };
  const seededInside = readLoftComposition(seeded, 0, 0.5, 0)!;
  const seededOutside = readLoftComposition(seeded, 0.8, 0.5, 0.8)!;
  const directInside = readLoftSolid({ solid: tracked, root: 0 }, 0, 0.5, 0)!;
  const directOutside = readLoftSolid({ solid: tracked, root: 0 }, 0.8, 0.5, 0.8)!;
  assert.equal(dipoleReads, 0, "seeded composition and direct full-solid reads resolve winding by BVH ray crossing");
  assert.equal(seededInside.distance, directInside.distance);
  assert.equal(seededOutside.distance, directOutside.distance);
  // Control: direct unseeded windLoftSolid falls back to solid-angle dipole summation.
  const controlInside = windLoftSolid(unseeded, 0, 0.5, 0);
  const controlOutside = windLoftSolid(unseeded, 0.8, 0.5, 0.8);
  assert.equal(dipoleReads, 2);
  assert.equal(controlInside > 0, seededInside.distance < 0);
  assert.equal(controlOutside > 0, seededOutside.distance < 0);
});
