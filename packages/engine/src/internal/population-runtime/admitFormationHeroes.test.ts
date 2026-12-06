import type { IAutoMovieFormationDesign } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitFormationHeroes } from "./admitFormationHeroes";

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
    assert.deepEqual(
      [...admitFormationHeroes(design([{ slot: 3, actor: "a" }, { slot: 0, actor: "b" }]))],
      [3, 0],
    );
    assert.equal(admitFormationHeroes(design([])).size, 0);
  });

  test("refuses a slot outside the formation, a repeated slot and a repeated actor", () => {
    assert.throws(
      () => admitFormationHeroes(design([{ slot: 4, actor: "a" }])),
      new RangeError('Formation "guard" slot 4 is outside 0..3.'),
    );
    assert.throws(
      () => admitFormationHeroes(design([{ slot: 1, actor: "a" }, { slot: 1, actor: "b" }])),
      new RangeError('Formation "guard" promotes slot 1 more than once.'),
    );
    assert.throws(
      () => admitFormationHeroes(design([{ slot: 1, actor: "a" }, { slot: 2, actor: "a" }])),
      new RangeError('Formation "guard" names hero actor "a" more than once.'),
    );
  });
});
