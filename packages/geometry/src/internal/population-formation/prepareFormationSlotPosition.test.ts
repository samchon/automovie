import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePopulationLayout, IAutoMoviePopulationPlacement } from "@automovie/interface";

import { watchSurface } from "../test/population/watchSurface";
import { formationSlotPosition } from "./formationSlotPosition";
import { prepareFormationSlotPosition } from "./prepareFormationSlotPosition";

// Two files 2 m apart about the anchor; the column puts slot 1 3 m ahead.
const LINE: IAutoMoviePopulationLayout = { kind: "grid", rows: 1, columns: 2, spacing: { x: 2, z: 1 } };
const COLUMN: IAutoMoviePopulationLayout = { kind: "grid", order: "columns", rows: 2, columns: 1, spacing: { x: 1, z: 3 } };
const FORMATION: IAutoMoviePopulationPlacement = {
  id: "unit",
  count: 2,
  layout: LINE,
  seed: 1,
  anchor: { x: 10, y: 2, z: 0 },
  facingDeg: 0,
};

describe("prepareFormationSlotPosition", () => {
  test("places each slot on its layout about the anchor", () => {
    const position = prepareFormationSlotPosition(FORMATION);
    assert.deepEqual(position(0), { x: 9, y: 2, z: 0 });
    assert.deepEqual(position(1), { x: 11, y: 2, z: 0 });
  });

  test("moves a slot along a reform toward the new layout", () => {
    const position = prepareFormationSlotPosition(FORMATION);
    assert.deepEqual(position(1, { layout: COLUMN, progress: 0.5 }), { x: 10.5, y: 2, z: 1.5 });
    assert.deepEqual(position(1, null), { x: 11, y: 2, z: 0 });
  });

  test("lifts a slot by the ground's relief from the anchor", () => {
    const position = prepareFormationSlotPosition({
      ...FORMATION,
      ground: [
        {
          id: "ramp",
          polygon: [{ x: 0, z: -10 }, { x: 20, z: -10 }, { x: 20, z: 10 }, { x: 0, z: 10 }],
          height: { kind: "plane", originHeight: 0, slopeX: 0.5, slopeZ: 0 },
          walkable: true,
        },
      ],
    });
    assert.deepEqual(position(1), { x: 11, y: 2.5, z: 0 });
    assert.deepEqual(position(0), { x: 9, y: 1.5, z: 0 });
  });

  test("builds the ground and each block that it touches once for all of its slots", () => {
    const BLOCK: number = 4;
    for (const blocks of [4, 8]) {
      let ground: number = 0;
      const read: number[] = new Array<number>(blocks).fill(0);
      const formation: IAutoMoviePopulationPlacement = {
        ...FORMATION,
        count: BLOCK * blocks,
        blocks: read.map((_, block) => ({
          count: BLOCK,
          offset: { x: block, z: 5 * block },
          get layout(): IAutoMoviePopulationLayout {
            ++read[block];
            return { kind: "grid", rows: 2, columns: 2, spacing: { x: 2, z: 1 } };
          },
        })),
        ground: [
          watchSurface(
            {
              id: "ramp",
              polygon: [{ x: -50, z: -50 }, { x: 80, z: -50 }, { x: 80, z: 80 }, { x: -50, z: 80 }],
              height: { kind: "plane", originHeight: 0, slopeX: 0.5, slopeZ: 0.25 },
              walkable: true,
            },
            (): void => void ++ground,
          ),
        ],
      };
      const sum = (): number => read.reduce((total, times) => total + times, 0);
      const forget = (): void => {
        ground = 0;
        read.fill(0);
      };
      // One place alone tells what a preparation of either costs.
      formationSlotPosition(formation, 0);
      const [oneGround, oneBlock] = [ground, sum()];
      // Each slot of all blocks but the last.
      const slots: number[] = Array.from({ length: BLOCK * (blocks - 1) }, (_, slot) => slot);
      forget();
      const apart = slots.map((slot) => formationSlotPosition(formation, slot));
      assert.equal(ground, slots.length * oneGround);
      assert.equal(sum(), slots.length * oneBlock);

      for (const order of [slots, [...slots].reverse()]) {
        forget();
        const position = prepareFormationSlotPosition(formation);
        for (const slot of order) assert.deepEqual(position(slot), apart[slot]);
        assert.equal(ground, oneGround);
        assert.deepEqual(read, read.map((_, block) => (block < blocks - 1 ? oneBlock : 0)));
      }
    }
  });
});
