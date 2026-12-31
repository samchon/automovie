import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGroundQueryPoint, IAutoMovieWorldSurface } from "@automovie/interface";

import { watchSurface } from "../test/population/watchSurface";
import { prepareReadGroundHeight } from "../world-surface-height/prepareReadGroundHeight";
import { formationGroundRelief } from "./formationGroundRelief";

// A 20 m square rising half a metre per metre along +X.
const RAMP: IAutoMovieWorldSurface = {
  id: "ramp",
  polygon: [
    { x: -10, z: -10 },
    { x: 10, z: -10 },
    { x: 10, z: 10 },
    { x: -10, z: 10 },
  ],
  height: { kind: "plane", originHeight: 1, slopeX: 0.5, slopeZ: 0 },
  walkable: true,
};

describe("formationGroundRelief", () => {
  const formation = { anchor: { x: 2, y: 7, z: 0 }, ground: [RAMP] };

  test("measures the ground under a point against the ground under the anchor", () => {
    assert.equal(formationGroundRelief(formation, { x: 6, z: 3 }), 2);
    assert.equal(formationGroundRelief(formation, { x: -2, z: 0 }), -2);
    assert.equal(formationGroundRelief(formation, { x: 2, z: 9 }), 0);
  });

  test("reads flat ground off every surface or without any", () => {
    assert.equal(formationGroundRelief(formation, { x: 20, z: 0 }), 0);
    assert.equal(formationGroundRelief({ ...formation, anchor: { x: 30, y: 0, z: 0 } }, { x: 6, z: 0 }), 0);
    assert.equal(formationGroundRelief({ anchor: formation.anchor }, { x: 6, z: 0 }), 0);
    assert.equal(formationGroundRelief({ anchor: formation.anchor, ground: [] }, { x: 6, z: 0 }), 0);
  });

  test("takes the surface under the height that a point asks from, about any anchor", () => {
    const level = (id: string, value: number, from: number): IAutoMovieWorldSurface => ({
      ...RAMP, id, height: { kind: "constant", value },
      polygon: [{ x: from, z: -10 }, { x: 10, z: -10 }, { x: 10, z: 10 }, { x: from, z: 10 }],
    });
    // A floor at 1 m and a deck at 4 m over its right half.
    const ground = [level("floor", 1, -10), level("deck", 4, 5)];
    const anchor = { x: 0, y: 0, z: 0 };
    assert.equal(formationGroundRelief({ anchor, ground }, { x: 7, z: 0 }), 3);
    assert.equal(formationGroundRelief({ anchor, ground }, { x: 7, z: 0, below: 2 }), 0);
    // The anchor asks from its own column as well, so on the deck it lies 3 m above the floor.
    assert.equal(formationGroundRelief({ anchor: { x: 7, y: 0, z: 0 }, ground }, { x: 0, z: 0 }), -3);
  });

  test("builds no index where the answer is zero without one", () => {
    let reads: number = 0;
    const watch = (surface: IAutoMovieWorldSurface): IAutoMovieWorldSurface => watchSurface(surface, () => void ++reads);
    const level: IAutoMovieWorldSurface = { ...RAMP, height: { kind: "constant", value: 3 } };
    const { anchor } = formation;
    const zero: readonly (readonly [readonly IAutoMovieWorldSurface[], IAutoMovieGroundQueryPoint])[] = [
      [[RAMP], { x: anchor.x, z: anchor.z }],
      [[level, { ...level, id: "beside" }], { x: 6, z: 3 }],
    ];
    for (const [ground, point] of zero) {
      const watched = ground.map(watch);
      reads = 0;
      assert.equal(formationGroundRelief({ anchor, ground: watched }, point), 0);
      assert.equal(reads, 0);
      // Asking for both heights builds the index and finds the same difference.
      const height = prepareReadGroundHeight(watched);
      assert.equal(height(point)! - height(anchor)!, 0);
      assert.ok(reads > 0);
    }
    const watched = [watch(RAMP)];
    reads = 0;
    prepareReadGroundHeight(watched);
    const build: number = reads;
    reads = 0;
    assert.equal(formationGroundRelief({ anchor, ground: watched }, { x: 6, z: 3 }), 2);
    assert.equal(reads, build);
  });
});
