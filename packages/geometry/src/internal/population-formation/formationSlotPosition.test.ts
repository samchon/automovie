import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePopulationPlacement, IAutoMovieWorldSurface } from "@automovie/interface";

import { watchPlaces } from "../test/population/watchPlaces";
import { watchSurface } from "../test/population/watchSurface";
import { formationSlotPosition } from "./formationSlotPosition";

/** Ground that climbs half a metre per metre along +X. */
const RAMP: IAutoMovieWorldSurface = {
  id: "ramp",
  polygon: [{ x: -50, z: -50 }, { x: 50, z: -50 }, { x: 50, z: 50 }, { x: -50, z: 50 }],
  height: { kind: "plane", originHeight: 0, slopeX: 0.5, slopeZ: 0 },
  walkable: true,
};

describe("formationSlotPosition", () => {
  test("lays out the block that holds the slot and no other", () => {
    for (const blocks of [4, 8]) {
      const read: number[] = new Array<number>(blocks).fill(0);
      const formation: IAutoMoviePopulationPlacement = {
        id: "unit",
        count: 2 * blocks,
        layout: { kind: "grid", rows: 1, columns: 1, spacing: { x: 1, z: 1 } },
        seed: 1,
        anchor: { x: 10, y: 2, z: 0 },
        facingDeg: 0,
        ground: [RAMP],
        blocks: read.map((_, block) => ({
          count: 2,
          offset: { x: 4 * block, z: 0 },
          layout: watchPlaces([{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 3 }], (): void => void ++read[block]),
        })),
      };
      // The second member of block 2 stands 8 m along the ramp, which is 4 m higher.
      assert.deepEqual(formationSlotPosition(formation, 5), { x: 18, y: 6, z: 3 });
      assert.deepEqual(read, read.map((_, block) => (block === 2 ? 1 : 0)));
    }
  });

  test("builds the ground for a place and not for a refusal", () => {
    let reads: number = 0;
    const formation: IAutoMoviePopulationPlacement = {
      id: "unit",
      count: 4,
      layout: watchPlaces([{ x: 2, y: 0, z: 0 }]),
      seed: 1,
      anchor: { x: 0, y: 0, z: 0 },
      facingDeg: 0,
      ground: [watchSurface(RAMP, (): void => void ++reads)],
    };
    assert.throws(() => formationSlotPosition(formation, 4), RangeError);
    // The list has a place for the first member alone.
    assert.throws(() => formationSlotPosition(formation, 1), RangeError);
    assert.equal(reads, 0);
    assert.deepEqual(formationSlotPosition(formation, 0), { x: 2, y: 1, z: 0 });
    assert.ok(reads > 0);
  });
});
