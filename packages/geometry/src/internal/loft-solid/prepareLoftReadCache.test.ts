import assert from "node:assert/strict";
import { test } from "vitest";

import { listTestLofts } from "../test/loft-solid/listTestLofts";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidReadCache } from "./ILoftSolidReadCache";
import { prepareLoftReadCache } from "./prepareLoftReadCache";
import { prepareLoftSolid } from "./prepareLoftSolid";
import { readLoftComposition } from "./readLoftComposition";

function place(solid: ILoftSolid, x: number): ILoftComposition.IPart {
  return {
    type: "part", solid, root: 0, name: String(x),
    frame: { origin: [x, 0, 0], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] },
  };
}

test("a prepared point compares no unrelated solids and one axis rejects distant places", () => {
  const solid: ILoftSolid = prepareLoftSolid(listTestLofts(1)[0]!.sketch);
  for (const count of [8, 16]) {
    let coordinates: number = 0;
    let comparisons: number = 0;
    const bounds: Float64Array = new Proxy(solid.bounds, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++coordinates;
        return Reflect.get(target, key, target);
      },
    });
    const solids: ILoftSolid[] = new Proxy<ILoftSolid[]>([], {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++comparisons;
        return Reflect.get(target, key, target);
      },
    });
    const far = Array.from({ length: count }, (_, i) => place({ ...solid, bounds }, 100 + i));
    const tree: ILoftComposition = { type: "union", radius: 0, children: [place(solid, 0), ...far] };
    const control: ILoftSolidReadCache = {
      count: 0, solids, frames: [], limits: [], readings: [], turns: [], nearests: [], clears: [],
    };
    const expected = readLoftComposition(tree, 0, 4, 0, Infinity, undefined, false, undefined, control);
    assert.equal(comparisons, count * (count + 1) / 2);
    assert.ok(coordinates >= 6 * count);
    comparisons = 0;
    coordinates = 0;
    const prepared = { ...prepareLoftReadCache(tree), solids };
    const result = readLoftComposition(tree, 0, 4, 0, Infinity, undefined, false, undefined, prepared);
    assert.equal(comparisons, 0);
    assert.equal(coordinates, count);
    assert.deepEqual(result, expected);
    assert.equal(result!.parts[0]!.part, tree.children[0]);
  }
});

test("repeated places retry wider misses and keep frame order and shares at each new point", () => {
  const solid: ILoftSolid = prepareLoftSolid(listTestLofts(1)[0]!.sketch);
  const near = place(solid, 0);
  const far = place(solid, 100);
  const other = place({ ...solid }, 100);
  const tree: ILoftComposition = {
    type: "union", radius: 0,
    children: [
      near, far, other,
      { type: "union", radius: 200, children: [place(solid, 100)] },
      { ...near, holds: new Float64Array(solid.positions.length / 3) },
      { type: "difference", radius: 0, children: [other, place(solid, 100)] },
    ],
  };
  const cache = prepareLoftReadCache(tree);
  for (const x of [0, 100, -1, 0]) {
    const expected = readLoftComposition(tree, x, 4, 0);
    const actual = readLoftComposition(tree, x, 4, 0, Infinity, undefined, false, undefined, cache);
    assert.deepEqual(actual, expected);
    assert.equal(cache.groups!.get(solid)!.count, 2);
    assert.equal(cache.groups!.get(other.solid)!.count, 1);
    if (x === 0) {
      assert.ok(cache.limits[1]! >= 200);
      assert.ok(cache.readings[1]);
    }
  }
});
