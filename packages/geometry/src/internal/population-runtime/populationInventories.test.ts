import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFormationDesign, IAutoMovieInstanceSetDesign } from "@automovie/interface";

import { AutoMovieGeometryPopulationRuntime } from "../../populationRuntime/AutoMovieGeometryPopulationRuntime";

function unit(id: string, overrides: Partial<IAutoMovieFormationDesign> = {}): IAutoMovieFormationDesign {
  return {
    id,
    model: "member",
    count: 2,
    layout: { kind: "line", files: 2, ranks: 1, spacing: { lateral: 1, depth: 1 } },
    anchor: { x: 0, y: 0, z: 0 },
    facingDeg: 0,
    seed: 1,
    capabilities: [],
    heroOverrides: [],
    ...overrides,
  };
}

function rows(id: string, layout: IAutoMovieInstanceSetDesign["layout"]): IAutoMovieInstanceSetDesign {
  return {
    id,
    model: "tree",
    count: 2,
    layout,
    anchor: { x: 0, y: 0, z: 0 },
    facingDeg: 0,
    seed: 1,
    variation: { scale: { min: 1, max: 1 }, palette: ["#2f6f2f"], traits: [] },
  };
}

describe("population inventories beside what is wrong with them", () => {
  test("a formation keeps the heroes that can stand and every member", () => {
    const answer = AutoMovieGeometryPopulationRuntime.formationInventory({
      projectionRadii: new Map([["member", 0.5]]),
      formations: new Map([["guard", unit("guard", {
        count: 3,
        heroOverrides: [
          { slot: 5, actor: "far" },
          { slot: 1, actor: "a" },
          { slot: 1, actor: "b" },
          { slot: 0, actor: "a" },
        ],
      })]]),
    });
    assert.ok(!answer.success);
    const { count, anonymousCount, heroes, bounds } = answer.value.guard!;
    assert.deepEqual(heroes.map(({ slot, actor }) => ({ slot, actor })), [{ slot: 1, actor: "a" }]);
    assert.deepEqual({ count, anonymousCount }, { count: 3, anonymousCount: 2 });
    // The third member stands on a second rank, one metre deeper.
    assert.equal(bounds.max.z, 1);
    assert.deepEqual(answer.errors.map(({ path }) => path), [
      '$input.formations["guard"].count',
      '$input.formations["guard"].heroOverrides[0].slot',
      '$input.formations["guard"].heroOverrides[2].slot',
      '$input.formations["guard"].heroOverrides[3].actor',
    ]);
  });

  test("a model of unknown size is told once and takes the size zero", () => {
    const answer = AutoMovieGeometryPopulationRuntime.formationInventory({
      formations: new Map([["a", unit("a")], ["b", unit("b")]]),
    });
    assert.ok(!answer.success);
    assert.deepEqual(Object.keys(answer.value), ["a", "b"]);
    assert.equal(answer.value.a!.projectionRadius, 0);
    assert.deepEqual(answer.errors.map(({ path }) => path), ['$input.projectionRadii["member"]']);
  });

  test("a set without a place is left out, and the others stand and can be read", () => {
    const answer = AutoMovieGeometryPopulationRuntime.instanceInventory({
      projectionRadii: new Map([["tree", 1]]),
      world: {
        routes: [{ id: "point", waypoints: [{ x: 4, z: 7 }], width: 1 }],
        instanceSets: [
          rows("lost", { kind: "along-route", route: "nowhere", lateralJitter: 0 }),
          rows("post", { kind: "along-route", route: "point", lateralJitter: 1 }),
          rows("field", { kind: "scatter", radius: 3 }),
        ],
      },
    });
    assert.ok(!answer.success);
    assert.deepEqual(Object.keys(answer.value), ["field", "post"]);
    assert.deepEqual(
      AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(answer.value.post!)(0).position,
      { x: 4, y: 0, z: 7 },
    );
    assert.deepEqual(answer.errors.map(({ path }) => path), [
      "$input.world.instanceSets[0]",
      "$input.world.instanceSets[1].layout.route",
    ]);
  });

  test("a choice is made from a broken table and only an empty one has none", () => {
    const elm = { id: "elm", model: "elm", weight: 0 };
    const choose = AutoMovieGeometryPopulationRuntime.selectInstancePrototype;
    const drawn = choose({ id: "grove", seed: 1, prototypes: [elm] }, 0, "ghost");
    assert.ok(!drawn.success);
    assert.equal(drawn.value, elm);
    assert.deepEqual(drawn.errors.map(({ path }) => path), ["$input.explicit", "$input.prototypes"]);
    assert.equal(choose({ id: "grove", seed: 1, prototypes: [] }, 0).value, null);
  });
});
