import { AutoMovieCoreResolve } from "../../../resolve/AutoMovieCoreResolve";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieTransform } from "@automovie/interface";

import { recompose } from "./recompose";

test("moves every descendant through a turned parent, leaving other nodes alone", () => {
  // The parent turns local (x, y, z) to (-y, x, z), then adds (4, -3, 2).
  const root = [
    0, 1, 0, 0,
    -1, 0, 0, 0,
    0, 0, 1, 0,
    4, -3, 2, 1,
  ];
  const stale = root.slice();
  const outside = root.slice();
  const world = new Map([["root", root], ["child", stale], ["outside", outside]]);
  recompose(
    "root",
    world,
    new Map([
      ["child", move(2, 1, 3)],
      ["grandchild", move(1, 0, -2)],
      ["sibling", move(0, -4, 0)],
    ]),
    new Map([["root", ["child", "sibling"]], ["child", ["grandchild"]]]),
  );
  assert.deepEqual(world.get("child")?.slice(12, 15), [3, -1, 5]);
  assert.deepEqual(world.get("grandchild")?.slice(12, 15), [3, 0, 3]);
  assert.deepEqual(world.get("sibling")?.slice(12, 15), [8, -3, 2]);
  assert.strictEqual(world.get("root"), root);
  assert.strictEqual(world.get("outside"), outside);
  assert.deepEqual(stale, root);
});

test("reports a missing local transform after earlier descendants have been written", () => {
  const root = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const world = new Map([["root", root]]);
  assert.throws(
    () => AutoMovieCoreResolve.recompose(
      "root",
      world,
      new Map([["present", move(1, -2, 3)]]),
      new Map([["root", ["present", "missing"]]]),
    ),
    /descendant local transform node "missing" was not provided/,
  );
  assert.deepEqual(world.get("present")?.slice(12, 15), [1, -2, 3]);
  assert.equal(world.has("missing"), false);
});

function move(x: number, y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}
