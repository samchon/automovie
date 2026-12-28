import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftComposition } from "./ILoftComposition";
import { keepNearestLoftPlanes } from "./keepNearestLoftPlanes";
import { listLoftCellSkins } from "./listLoftCellSkins";
import { prepareLoftSolid } from "./prepareLoftSolid";

const ring = (y: number): AutoMovieVector3Tuple[] => [[1, y, 0], [0, y, 1], [-1, y, 0], [0, y, -1]];
const SOLID = prepareLoftSolid({ detail: 1, rows: [ring(0), ring(1)], start: [0, -1, 0], end: [0, 2, 0] });
const part = (name: string): ILoftComposition.IPart => ({ type: "part", name, solid: SOLID, frame: null, root: 0 });

/** A tree whose blends count how often their children are asked for. */
function grow(): { readonly tree: ILoftComposition; readonly walks: number[] } {
  const walks: number[] = [];
  const union = (radius: number, children: readonly ILoftComposition[]): ILoftComposition => {
    const at: number = walks.push(0) - 1;
    return { type: "union", radius, get children() { ++walks[at]!; return children; } };
  };
  const [a, b, c, d, e] = ["a", "b", "c", "d", "e"].map(part) as [ILoftComposition, ILoftComposition, ILoftComposition, ILoftComposition, ILoftComposition];
  return { tree: union(0, [a, union(5, [b, union(1, [c, d])]), e]), walks };
}

test("a join as wide as the cell is one skin, and every part is numbered in one walk", () => {
  for (const [size, places, round] of [
    [0.5, [[0], [1, 2, 3], [4]], 0],
    [5, [[0], [1, 2, 3], [4]], 0],
    [6, [[0], [1], [2], [3], [4]], 5],
  ] as const) {
    const { tree, walks } = grow();
    const numbered: string[] = [];
    const listed = listLoftCellSkins(tree, size, ({ name }) => numbered.push(name) - 1);
    assert.deepEqual(listed.skins.map((skin) => skin.places), places);
    assert.equal(listed.round, round);
    assert.deepEqual(numbered, ["a", "b", "c", "d", "e"]);
    assert.deepEqual(walks, [1, 1, 1]);
  }
});

test("the nearest planes are those that a stable sort puts first", () => {
  for (let count: number = 0; count < 12; ++count) {
    // Every distance comes several times.
    const planes = Array.from({ length: count }, (_, i) => ({ i, far: (i * 7 + 3) % 5 }));
    const kept: { readonly i: number; readonly far: number }[] = [];
    for (const plane of planes) keepNearestLoftPlanes(kept, plane, 3);
    assert.deepEqual(kept, [...planes].sort((a, b) => a.far - b.far).slice(0, 3));
  }
});
