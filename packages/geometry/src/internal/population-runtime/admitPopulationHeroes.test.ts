import type { IAutoMoviePopulationDesign } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { admitPopulationHeroes } from "./admitPopulationHeroes";
import { refusePopulation } from "./refusePopulation";

function guard(
  heroes?: IAutoMoviePopulationDesign.IHero[],
): Pick<IAutoMoviePopulationDesign, "id" | "count" | "heroes"> {
  return { id: "guard", count: 4, ...(heroes && { heroes }) };
}

describe("admitPopulationHeroes", () => {
  test("returns the promoted slots in their order", () => {
    const heroes: IAutoMoviePopulationDesign.IHero[] = [
      { slot: 3, actor: "a" },
      { slot: 0, actor: "b" },
    ];
    assert.deepEqual(admitPopulationHeroes(guard(heroes), refusePopulation), heroes);
    assert.deepEqual(admitPopulationHeroes(guard(), refusePopulation), []);
  });

  test("tells a slot outside the population, a repeated slot and a repeated actor, and keeps the rest", () => {
    const keep: IAutoMoviePopulationDesign.IHero = { slot: 1, actor: "a" };
    for (const [wrong, path, reason] of [
      [{ slot: 4, actor: "b" }, "heroes[1].slot", 'Population "guard" slot 4 is outside 0..3.'],
      [{ slot: 1, actor: "b" }, "heroes[1].slot", 'Population "guard" promotes slot 1 more than once.'],
      [{ slot: 2, actor: "a" }, "heroes[1].actor", 'Population "guard" names hero actor "a" more than once.'],
    ] as const) {
      const told: string[][] = [];
      assert.deepEqual(
        admitPopulationHeroes(guard([keep, wrong]), (finding) =>
          told.push([finding.path, finding.message]),
        ),
        [keep],
      );
      assert.deepEqual(told, [[path, reason]]);
      assert.throws(
        () => admitPopulationHeroes(guard([keep, wrong]), refusePopulation),
        new RangeError(reason),
      );
    }
  });
});
