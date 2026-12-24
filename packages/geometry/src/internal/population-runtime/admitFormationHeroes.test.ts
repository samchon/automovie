import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFormationDesign } from "@automovie/interface";

import { admitFormationHeroes } from "./admitFormationHeroes";
import { refusePopulation } from "./refusePopulation";

function design(heroOverrides: IAutoMovieFormationDesign["heroOverrides"]): IAutoMovieFormationDesign {
  return {
    id: "guard",
    model: "soldier",
    count: 4,
    layout: { kind: "line", files: 4, ranks: 1, spacing: { lateral: 1, depth: 1 } },
    anchor: { x: 0, y: 0, z: 0 },
    facingDeg: 0,
    seed: 1,
    capabilities: [],
    heroOverrides,
  };
}

describe("admitFormationHeroes", () => {
  test("returns the promoted slots", () => {
    const heroes = [{ slot: 3, actor: "a" }, { slot: 0, actor: "b" }];
    assert.deepEqual(admitFormationHeroes(design(heroes), refusePopulation), heroes);
    assert.deepEqual(admitFormationHeroes(design([]), refusePopulation), []);
  });

  test("tells a slot outside the formation, a repeated slot and a repeated actor, and keeps the rest", () => {
    const keep = { slot: 1, actor: "a" };
    for (const [wrong, reason] of [
      [{ slot: 4, actor: "b" }, 'Formation "guard" slot 4 is outside 0..3.'],
      [{ slot: 1, actor: "b" }, 'Formation "guard" promotes slot 1 more than once.'],
      [{ slot: 2, actor: "a" }, 'Formation "guard" names hero actor "a" more than once.'],
    ] as const) {
      const told: string[] = [];
      assert.deepEqual(admitFormationHeroes(design([keep, wrong]), ({ message }) => told.push(message)), [keep]);
      assert.deepEqual(told, [reason]);
      assert.throws(() => admitFormationHeroes(design([keep, wrong]), refusePopulation), new RangeError(reason));
    }
  });
});
