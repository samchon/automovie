import type { IAutoMoviePopulationDesign } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryPopulationRuntime } from "../../populationRuntime/AutoMovieGeometryPopulationRuntime";

const { populationInventory, preparePopulationSlot, selectInstancePrototype } =
  AutoMovieGeometryPopulationRuntime;

function unit(
  id: string,
  overrides: Partial<IAutoMoviePopulationDesign> = {},
): IAutoMoviePopulationDesign {
  return {
    id,
    model: "member",
    count: 2,
    layout: { kind: "grid", rows: 1, columns: 2, spacing: { x: 1, z: 1 } },
    anchor: { x: 0, y: 0, z: 0 },
    facingDeg: 0,
    seed: 1,
    ...overrides,
  };
}

const projectionRadii: ReadonlyMap<string, number> = new Map([["member", 0.5]]);

describe("an inventory of populations beside what is wrong with it", () => {
  test("keeps the heroes that can stand and every member", () => {
    const answer = populationInventory({
      projectionRadii,
      populations: [
        unit("guard", {
          count: 3,
          heroes: [
            { slot: 5, actor: "far" },
            { slot: 1, actor: "a" },
            { slot: 1, actor: "b" },
            { slot: 0, actor: "a" },
          ],
        }),
      ],
    });
    assert.ok(!answer.success);
    const { count, anonymousCount, heroes, bounds } = answer.value.guard!;
    assert.deepEqual(heroes.map(({ slot, actor }) => [slot, actor]), [[1, "a"]]);
    assert.deepEqual([count, anonymousCount], [3, 2]);
    // The third member stands in a second row, one metre deeper.
    assert.equal(bounds.max.z, 1);
    assert.deepEqual(
      answer.errors.map(({ path }) => path),
      [
        "$input.populations[0].count",
        "$input.populations[0].heroes[0].slot",
        "$input.populations[0].heroes[2].slot",
        "$input.populations[0].heroes[3].actor",
      ],
    );
  });

  test("tells a model of unknown size once and gives it the size zero", () => {
    const answer = populationInventory({ populations: [unit("b"), unit("a")] });
    assert.ok(!answer.success);
    assert.deepEqual(Object.keys(answer.value), ["a", "b"]);
    assert.equal(answer.value.a!.projectionRadius, 0);
    assert.deepEqual(
      answer.errors.map(({ path }) => path),
      ['$input.projectionRadii["member"]'],
    );
  });

  test("leaves out a population without a place, and the others stand and can be read", () => {
    const answer = populationInventory({
      projectionRadii,
      world: { routes: [{ id: "point", waypoints: [{ x: 4, z: 7 }], width: 1 }] },
      populations: [
        unit("lost", { layout: { kind: "path", along: { route: "nowhere" } } }),
        unit("post", { layout: { kind: "path", along: { route: "point" }, lateralJitter: 1 } }),
        unit("field", { layout: { kind: "scatter", over: { radius: 3 } } }),
      ],
    });
    assert.ok(!answer.success);
    assert.deepEqual(Object.keys(answer.value), ["field", "post"]);
    assert.deepEqual(preparePopulationSlot(answer.value.post!)(0).position, {
      x: 4,
      y: 0,
      z: 7,
    });
    assert.deepEqual(
      answer.errors.map(({ path }) => path),
      [
        "$input.populations[0].layout.along.route",
        "$input.populations[0]",
        "$input.populations[1].layout.along.route",
      ],
    );
  });

  test("keeps the last of two populations of one id, and answers an empty list", () => {
    const answer = populationInventory({
      projectionRadii,
      populations: [unit("a"), unit("a", { count: 1 })],
    });
    assert.ok(!answer.success);
    assert.equal(answer.value.a!.count, 1);
    assert.deepEqual(answer.errors.map(({ path }) => path), ["$input.populations[1].id"]);
    assert.deepEqual(populationInventory({ populations: [] }), { success: true, value: {} });
  });

  test("chooses a model from a broken table, and none from an empty one", () => {
    const elm = { id: "elm", model: "elm", weight: 0 };
    const drawn = selectInstancePrototype(
      { id: "grove", seed: 1, prototypes: [elm] },
      0,
      "ghost",
    );
    assert.ok(!drawn.success);
    assert.equal(drawn.value, elm);
    assert.deepEqual(
      drawn.errors.map(({ path }) => path),
      ["$input.explicit", "$input.prototypes"],
    );
    assert.equal(
      selectInstancePrototype({ id: "grove", seed: 1, prototypes: [] }, 0).value,
      null,
    );
  });
});
