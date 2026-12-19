import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypePoolWater } from "./AutoMovieArchetypePoolWater";

describe("AutoMovieArchetypePoolWater", (): void => {
  test("lays a translucent water sheet at local Y zero with its width and length", (): void => {
    const built = AutoMovieArchetypePoolWater.create({ width: 10, length: 25 }, 1);
    assert.ok(built.success, JSON.stringify(built));
    const water = built.value.affordance("water");
    assert.equal(water.kind, "surface");
    assert.equal(water.frame.translation.y, 0);
    assert.equal(water.width, 10);
    assert.equal(water.depth, 25);
    assert.deepEqual(
      built.value.parts.map((part) => part.id),
      ["surface"],
    );
  });

  test("draws both spans from the seed when omitted", (): void => {
    const built = AutoMovieArchetypePoolWater.create({ id: "lane" }, 2);
    assert.ok(built.success, JSON.stringify(built));
    assert.equal(built.value.id, "lane");
    const water = built.value.affordance("water");
    assert.ok(water.width !== undefined && water.width >= 2.5 && water.width <= 25);
    assert.ok(water.depth !== undefined && water.depth >= 5 && water.depth <= 50);
  });

  test("refuses a water span outside its band", (): void => {
    for (const change of [{ width: 0 }, { length: 100 }]) {
      const built = AutoMovieArchetypePoolWater.create(change, 1);
      assert.ok(!built.success, JSON.stringify(change));
    }
  });
});
