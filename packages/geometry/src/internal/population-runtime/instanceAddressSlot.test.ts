import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCompiledPopulation, IAutoMovieExplicitInstanceTransform } from "@automovie/interface";

import { instanceAddress } from "./instanceAddress";
import { instanceAddressSlot } from "./instanceAddressSlot";

function transform(id: string): IAutoMovieExplicitInstanceTransform {
  return {
    id,
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

const GRID = {
  id: "trees",
  count: 12,
  layout: { kind: "grid", rows: 3, columns: 4, spacing: { x: 1, z: 1 } },
} as IAutoMovieCompiledPopulation;

const EXPLICIT = {
  id: "rocks",
  count: 2,
  layout: { kind: "explicit", transforms: [transform("a"), transform("b"), transform("c")] },
} as IAutoMovieCompiledPopulation;

describe("instanceAddressSlot", () => {
  test("inverts instanceAddress for every slot of a laid and an explicit population", () => {
    for (let slot: number = 0; slot < GRID.count; ++slot)
      assert.equal(instanceAddressSlot(GRID, instanceAddress(GRID, slot)), slot);
    for (let slot: number = 0; slot < EXPLICIT.count; ++slot)
      assert.equal(instanceAddressSlot(EXPLICIT, instanceAddress(EXPLICIT, slot)), slot);
  });

  test("finds the first of two members with one id, and a member without an id by its number", () => {
    const twice = {
      ...EXPLICIT, count: 3, layout: { kind: "explicit", transforms: [transform("a"), transform("a")] },
    } as IAutoMovieCompiledPopulation;
    assert.equal(instanceAddressSlot(twice, "population:rocks:a"), 0);
    // The list ends before the third member, which keeps the address of its slot.
    assert.equal(instanceAddress(twice, 2), "population:rocks:slot:000002");
    assert.equal(instanceAddressSlot(twice, "population:rocks:slot:000002"), 2);
    // The second has an id, so its number is no address.
    assert.equal(instanceAddressSlot(twice, "population:rocks:slot:000001"), null);
  });

  test("refuses a foreign prefix, a malformed index and a slot past the count", () => {
    assert.equal(instanceAddressSlot(GRID, "population:other:slot:000001"), null);
    assert.equal(instanceAddressSlot(GRID, "population:trees:slot:1"), null);
    assert.equal(instanceAddressSlot(GRID, "population:trees:slot:00001x"), null);
    assert.equal(instanceAddressSlot(GRID, "population:trees:slot:000012"), null);
    // An explicit transform beyond the set's count is not a member.
    assert.equal(instanceAddressSlot(EXPLICIT, "population:rocks:c"), null);
    assert.equal(instanceAddressSlot(EXPLICIT, "population:rocks:z"), null);
  });
});
